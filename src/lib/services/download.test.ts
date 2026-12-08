import { downloadText } from "./download";

describe("downloadText", () => {
  beforeEach(() => {
    // jsdom implements neither object URLs nor navigation on click.
    URL.createObjectURL = vi.fn(() => "blob:test");
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("downloads the text under the given name and leaves no link behind", async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      expect(this.download).toBe("plan.csv");
      expect(this.href).toBe("blob:test");
      expect(this.isConnected).toBe(true);
    });

    downloadText("plan.csv", "a,b\n1,2", "text/csv");

    expect(click).toHaveBeenCalledOnce();
    expect(document.querySelector("a")).toBeNull();
    const blob = vi.mocked(URL.createObjectURL).mock.calls[0]![0] as Blob;
    expect(blob.type).toBe("text/csv;charset=utf-8");
    await expect(blob.text()).resolves.toBe("a,b\n1,2");
  });

  it("releases the object URL only after the download has started", () => {
    vi.useFakeTimers();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    downloadText("letter.txt", "Dear Sir/Madam");
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:test");
  });
});
