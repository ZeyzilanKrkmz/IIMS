import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Button } from "../components/Button";

/*
 * Button: loading durumunda aria-busy ve disabled; mukerrer tiklama korumasi
 * (disabled iken onClick cagrilmaz). DESIGN 8/10.
 */

describe("Button", () => {
  it("varsayilan primary varyanti ve tiklama", () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Kaydet</Button>);
    const btn = screen.getByRole("button", { name: "Kaydet" });
    expect(btn.className).toContain("btn--primary");
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("loading iken aria-busy, disabled ve tiklanamaz", () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Yukle
      </Button>,
    );
    const btn = screen.getByRole("button");
    expect(btn).toHaveAttribute("aria-busy", "true");
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("destructive varyant sinifi uygular", () => {
    render(<Button variant="destructive">Sil</Button>);
    expect(screen.getByRole("button", { name: "Sil" }).className).toContain(
      "btn--destructive",
    );
  });
});
