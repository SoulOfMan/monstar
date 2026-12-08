import { useEffect } from "react";

/** Dialogs and menus render outside the page frame, so the light look is also set on the document while an admin page is open. */
export function useAdminLight() {
  useEffect(() => {
    document.documentElement.classList.add("admin-light");
    return () => document.documentElement.classList.remove("admin-light");
  }, []);
}
