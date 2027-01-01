import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vite-plus/test";

import { Counter } from "./counter";

afterEach(cleanup);

describe("カウンター", () => {
  it("押すたびに回数が増える", () => {
    render(<Counter />);
    const button = screen.getByRole("button", { name: "0 回押しました" });

    fireEvent.click(button);
    fireEvent.click(button);

    expect(button.textContent).toBe("2 回押しました");
  });
});
