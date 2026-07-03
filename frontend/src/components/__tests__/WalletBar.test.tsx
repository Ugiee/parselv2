import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { WalletBar } from "../WalletBar";

describe("WalletBar", () => {
  it("shows a connect button and fires onConnect when clicked", () => {
    const onConnect = vi.fn();
    render(
      <WalletBar
        address={null}
        busy={false}
        onConnect={onConnect}
        onDisconnect={() => {}}
      />,
    );

    fireEvent.click(screen.getByText("Cüzdanı Bağla"));
    expect(onConnect).toHaveBeenCalledOnce();
  });

  it("renders a shortened address when connected", () => {
    render(
      <WalletBar
        address="GABCDEF1234567890XYZ"
        busy={false}
        onConnect={() => {}}
        onDisconnect={() => {}}
      />,
    );

    expect(screen.getByText("GABC…0XYZ")).toBeInTheDocument();
    expect(screen.getByText("Çıkış")).toBeInTheDocument();
  });
});
