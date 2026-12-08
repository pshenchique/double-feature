import { createRoot } from "react-dom/client";
import CompatibilityCard from "./components/CompatibilityCard";
import { getProfileUsername } from "./lib/letterboxd";


const CARD_ID = "double-feature-compatibility";

function mountCard(target: string) {
  document.getElementById(CARD_ID)?.remove();

  const mountPoint = document.createElement("section");
  mountPoint.id = CARD_ID;
  const profileHeader = document.querySelector(
    ".profile-header, .profile-stats, #content .col-17",
  );
  profileHeader?.insertAdjacentElement("afterend", mountPoint);

  if (mountPoint.isConnected) {
    createRoot(mountPoint).render(<CompatibilityCard target={target} />);
  }
}

export default defineContentScript({
  matches: ["*://letterboxd.com/*", "*://*.letterboxd.com/*"],
  runAt: "document_idle",
  main() {
    const target = getProfileUsername();
    if (target) mountCard(target);
  },
});
