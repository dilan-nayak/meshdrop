import { render, screen } from "@testing-library/react";
import { RoomSidebar } from "./RoomSidebar";

describe("RoomSidebar", () => {
  it("renders meshdrop branding and room list", () => {
    render(
      <RoomSidebar
        nickname="BlueTiger42"
        activeRoomId="global"
        rooms={[
          {
            id: "global",
            name: "Global Lobby",
            type: "GLOBAL",
            passwordProtected: false,
            memberCount: 2,
            expiresAt: null
          }
        ]}
        unlockedRoomIds={[]}
        onSelectRoom={() => {}}
        onCreateRoom={() => {}}
        onEditNickname={() => {}}
        onToggleTheme={() => {}}
        themeMode="light"
      />
    );

    expect(screen.getByText("MeshDrop")).toBeInTheDocument();
    expect(screen.getByText("Global Lobby")).toBeInTheDocument();
  });
});
