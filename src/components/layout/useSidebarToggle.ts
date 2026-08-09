"use client";

import { useCallback, useState } from "react";

export function useSidebarToggle() {
  const [visible, setVisible] = useState(true);

  const toggleSidebar = useCallback(() => {
    setVisible((value) => !value);
  }, []);

  const showSidebar = useCallback(() => setVisible(true), []);
  const hideSidebar = useCallback(() => setVisible(false), []);

  return {
    visible,
    toggleSidebar,
    showSidebar,
    hideSidebar,
  };
}
