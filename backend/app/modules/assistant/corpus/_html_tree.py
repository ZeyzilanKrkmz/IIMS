"""A tiny HTML tree built on the standard library ``html.parser`` (no dependency)."""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from html.parser import HTMLParser

_VOID = frozenset({"br", "hr", "img", "meta", "link", "input", "col", "wbr"})
_SKIPPED = frozenset({"script", "style"})


@dataclass(eq=False)
class Node:
    """An element with its attributes and ordered children (elements or text)."""

    tag: str
    attrs: dict[str, str]
    children: list[Node | str] = field(default_factory=list)

    def classes(self) -> frozenset[str]:
        return frozenset(self.attrs.get("class", "").split())

    def elements(self) -> list[Node]:
        return [child for child in self.children if isinstance(child, Node)]


class _Builder(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.root = Node("#root", {})
        self._stack: list[Node] = [self.root]

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        node = Node(tag, {k: v or "" for k, v in attrs})
        self._stack[-1].children.append(node)
        if tag not in _VOID:
            self._stack.append(node)

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self._stack[-1].children.append(Node(tag, {k: v or "" for k, v in attrs}))

    def handle_endtag(self, tag: str) -> None:
        for index in range(len(self._stack) - 1, 0, -1):
            if self._stack[index].tag == tag:
                del self._stack[index:]
                return

    def handle_data(self, data: str) -> None:
        self._stack[-1].children.append(data)


def build_tree(html: str) -> Node:
    """Parse ``html`` into a tree; tolerant of unclosed and stray tags."""
    builder = _Builder()
    builder.feed(html)
    builder.close()
    return builder.root


def find_all(
    node: Node, tag: str | None = None, cls: str | None = None, id_: str | None = None
) -> list[Node]:
    """Descendants of ``node`` (depth first) matching every given criterion."""
    found: list[Node] = []
    for child in node.elements():
        if (
            (tag is None or child.tag == tag)
            and (cls is None or cls in child.classes())
            and (id_ is None or child.attrs.get("id") == id_)
        ):
            found.append(child)
        found.extend(find_all(child, tag, cls, id_))
    return found


def _collect(node: Node, parts: list[str]) -> None:
    for child in node.children:
        if isinstance(child, str):
            parts.append(child)
        elif child.tag == "br":
            parts.append(" ")
        elif child.tag not in _SKIPPED:
            _collect(child, parts)


def text(node: Node) -> str:
    """Visible text of ``node`` with whitespace collapsed."""
    parts: list[str] = []
    _collect(node, parts)
    return re.sub(r"\s+", " ", "".join(parts)).strip()
