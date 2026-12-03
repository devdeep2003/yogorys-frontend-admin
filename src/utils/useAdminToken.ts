import { useEffect, useState } from "react";
import { TOKEN_EVENT } from "./events";
import { getToken } from "./token";

export function useAdminToken() {
  const [token, setTokenState] = useState<string | null>(() => getToken());

  useEffect(() => {
    const sync = () => setTokenState(getToken());
    window.addEventListener(TOKEN_EVENT, sync);
    return () => window.removeEventListener(TOKEN_EVENT, sync);
  }, []);

  return token;
}
