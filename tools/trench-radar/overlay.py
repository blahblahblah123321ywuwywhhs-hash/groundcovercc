"""Fullscreen red alert overlay (macOS). Runs on main thread via tkinter."""

from __future__ import annotations

import threading
import tkinter as tk
from typing import Callable


class RedAlertOverlay:
    def __init__(self, alpha: float = 0.45, auto_dismiss_seconds: int = 8) -> None:
        self.alpha = max(0.15, min(0.85, alpha))
        self.auto_dismiss_seconds = auto_dismiss_seconds
        self._root: tk.Tk | None = None
        self._thread: threading.Thread | None = None
        self._lock = threading.Lock()

    def show(self, title: str, message: str, on_dismiss: Callable[[], None] | None = None) -> None:
        with self._lock:
            if self._thread and self._thread.is_alive():
                # Queue replace by scheduling on tk thread
                if self._root:
                    self._root.after(0, lambda: self._set_content(title, message))
                return
            self._thread = threading.Thread(
                target=self._run,
                args=(title, message, on_dismiss),
                daemon=True,
            )
            self._thread.start()

    def _set_content(self, title: str, message: str) -> None:
        if not self._root:
            return
        for w in self._root.winfo_children():
            if isinstance(w, tk.Label):
                w.destroy()
        self._build_labels(self._root, title, message)

    def _build_labels(self, root: tk.Tk, title: str, message: str) -> None:
        tk.Label(
            root,
            text=title,
            font=("Helvetica", 28, "bold"),
            fg="white",
            bg="#cc0000",
        ).pack(expand=True)
        tk.Label(
            root,
            text=message,
            font=("Helvetica", 16),
            fg="#ffe0e0",
            bg="#cc0000",
            wraplength=900,
            justify="center",
        ).pack(pady=20)
        tk.Label(
            root,
            text="Click anywhere to dismiss · NFA",
            font=("Helvetica", 12),
            fg="#ffcccc",
            bg="#cc0000",
        ).pack(side=tk.BOTTOM, pady=40)

    def _run(self, title: str, message: str, on_dismiss: Callable[[], None] | None) -> None:
        root = tk.Tk()
        self._root = root
        root.title("Trench Radar")
        root.configure(bg="#cc0000")
        root.attributes("-fullscreen", True)
        root.attributes("-topmost", True)
        try:
            root.attributes("-alpha", self.alpha)
        except tk.TclError:
            pass

        self._build_labels(root, title, message)

        def dismiss(_event=None) -> None:
            root.destroy()
            self._root = None
            if on_dismiss:
                on_dismiss()

        root.bind("<Button-1>", dismiss)
        root.bind("<Escape>", dismiss)
        root.bind("<Key>", dismiss)

        if self.auto_dismiss_seconds > 0:
            root.after(self.auto_dismiss_seconds * 1000, dismiss)

        root.mainloop()
