import "@testing-library/jest-dom/vitest";

// jsdom has no modal dialogs: open/close toggle the attribute, and Esc fires `cancel` after the keydown
// has finished dispatching, as browsers do.
// Node-environment tests (e.g. budgets) have no DOM.
if (typeof window !== "undefined") {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
  window.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    queueMicrotask(() => {
      const d = document.querySelector<HTMLDialogElement>("dialog[open]");
      if (d && d.dispatchEvent(new Event("cancel", { cancelable: true }))) d.close();
    });
  });
}
