import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApiError, askAssistant } from "@/lib/api";
import { AssistantPanel } from "@/components/AssistantPanel";
import type { AssistantAnswer } from "@/types/assistant";

vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api");
  return { ...actual, askAssistant: vi.fn() };
});

const DISCLAIMER = "Bu yanıt bilgilendirme amaçlıdır; resmî karar ya da komisyon görüşü değildir.";

const ANSWER: AssistantAnswer = {
  answer: "Telefon biçimi: numara on hane yazılır.",
  sources: [{ id: "m7", label: "S1 v1, madde 7" }],
  refused: false,
  refusal_reason: null,
  disclaimer: DISCLAIMER,
  generator: "MOCK_EXTRACTIVE",
  corpus: "DEMO-KORPUS",
};

const REFUSAL: AssistantAnswer = {
  answer: "Bunu resmî belgelerde bulamadım. Lütfen staj komisyonuna danışın.",
  sources: [],
  refused: true,
  refusal_reason: "NO_SOURCE",
  disclaimer: DISCLAIMER,
  generator: "MOCK_EXTRACTIVE",
  corpus: "DEMO-KORPUS",
};

function renderPanel() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AssistantPanel />
    </QueryClientProvider>,
  );
}

async function openPanel(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Asistan" }));
  return screen.getByRole("textbox", { name: "Sorunuz" });
}

// Suslu parantez sart: ok-fonksiyonun dondurdugu deger vitest'te TEMIZLIK callback'i sayilir.
beforeEach(() => {
  vi.mocked(askAssistant).mockReset();
});

describe("Asistan paneli", () => {
  it("kapalı başlar ve düğme ile açılır", async () => {
    const user = userEvent.setup();
    renderPanel();
    const toggle = screen.getByRole("button", { name: "Asistan" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("textbox", { name: "Sorunuz" })).not.toBeInTheDocument();

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("textbox", { name: "Sorunuz" })).toBeInTheDocument();
    expect(screen.getByText(/başvurunuz veya belgeniz hakkında bilgi veremez/i)).toBeInTheDocument();
  });

  it("boş ve yalnız boşluk soruda gönder devre dışıdır", async () => {
    const user = userEvent.setup();
    renderPanel();
    const input = await openPanel(user);
    const send = screen.getByRole("button", { name: "Sor" });
    expect(send).toBeDisabled();
    await user.type(input, "   ");
    expect(send).toBeDisabled();
    await user.type(input, "a");
    expect(send).toBeEnabled();
  });

  it("501 karakterde gönder devre dışıdır ve sayaç uyarır", async () => {
    const user = userEvent.setup();
    renderPanel();
    const input = await openPanel(user);
    fireEvent.change(input, { target: { value: "a".repeat(501) } });
    expect(screen.getByRole("button", { name: "Sor" })).toBeDisabled();
    expect(screen.getByText("501/500")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(/en fazla 500 karakter/i);
  });

  it("cevabı, kaynağını, uyarıyı ve DEMO/MOCK rozetini gösterir", async () => {
    vi.mocked(askAssistant).mockResolvedValue(ANSWER);
    const user = userEvent.setup();
    renderPanel();
    const input = await openPanel(user);
    await user.type(input, "Telefon nasıl yazılır?");
    await user.click(screen.getByRole("button", { name: "Sor" }));

    expect(await screen.findByText(ANSWER.answer)).toBeInTheDocument();
    expect(screen.getByText("Kaynak: S1 v1, madde 7")).toBeInTheDocument();
    expect(screen.getByText(DISCLAIMER)).toBeInTheDocument();
    expect(screen.getByText(/MOCK_EXTRACTIVE/)).toBeInTheDocument();
    expect(screen.getByText(/DEMO-KORPUS/)).toBeInTheDocument();
    expect(askAssistant).toHaveBeenCalledWith("Telefon nasıl yazılır?");
    expect(document.querySelector('[data-state="answer"]')).not.toBeNull();
  });

  it("ret cevaptan görsel olarak ayrıdır ve kaynak göstermez", async () => {
    vi.mocked(askAssistant).mockResolvedValue(REFUSAL);
    const user = userEvent.setup();
    renderPanel();
    const input = await openPanel(user);
    await user.type(input, "bugün hava nasıl");
    await user.click(screen.getByRole("button", { name: "Sor" }));

    expect(await screen.findByText(REFUSAL.answer)).toBeInTheDocument();
    expect(document.querySelector('[data-state="refused"]')).not.toBeNull();
    expect(screen.queryByText(/^Kaynak:/)).not.toBeInTheDocument();
    expect(screen.getByText(DISCLAIMER)).toBeInTheDocument();
  });

  it("korpus yoksa (503) dürüst bir hata gösterir", async () => {
    vi.mocked(askAssistant).mockRejectedValue(new ApiError(503, "corpus_unavailable", "x"));
    const user = userEvent.setup();
    renderPanel();
    const input = await openPanel(user);
    await user.type(input, "telefon");
    await user.click(screen.getByRole("button", { name: "Sor" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Asistan şu an kullanılamıyor: kural metni yüklenmedi.",
    );
  });

  it("ağ hatasında genel bir hata gösterir ve sahte cevap üretmez", async () => {
    vi.mocked(askAssistant).mockRejectedValue(new ApiError(0, "NETWORK", "x"));
    const user = userEvent.setup();
    renderPanel();
    const input = await openPanel(user);
    await user.type(input, "telefon");
    await user.click(screen.getByRole("button", { name: "Sor" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/bağlanılamadı/i);
    expect(screen.queryByText(/^Kaynak:/)).not.toBeInTheDocument();
  });

  it("bekleme sırasında art arda tıklama tek istek gönderir", async () => {
    let resolve: (value: AssistantAnswer) => void = () => {};
    vi.mocked(askAssistant).mockImplementation(
      () => new Promise<AssistantAnswer>((r) => (resolve = r)),
    );
    const user = userEvent.setup();
    renderPanel();
    const input = await openPanel(user);
    await user.type(input, "telefon");
    const send = screen.getByRole("button", { name: /Sor/ });
    await user.dblClick(send);

    expect(askAssistant).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Aranıyor")).toBeInTheDocument();
    expect(send).toBeDisabled();
    resolve(ANSWER);
    expect(await screen.findByText(ANSWER.answer)).toBeInTheDocument();
  });
});
