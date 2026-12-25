import { useState, useEffect, useCallback, useRef } from "react";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

import { app } from "@/config/firebase.config";
import { usersApi } from "@/services/api";
import useUserStore from "@/stores/useUserStore";

const inflightSessionSyncs = new Map();

export const syncFirebaseSession = async (userCred) => {
  const uid = userCred?.uid;
  if (!uid) return null;

  if (inflightSessionSyncs.has(uid)) {
    return inflightSessionSyncs.get(uid);
  }

  const syncPromise = (async () => {
    const token = await userCred.getIdToken();
    const response = await usersApi.validate(token);
    return (
      response?.data?.user || response?.user || response?.data || response
    );
  })();

  inflightSessionSyncs.set(uid, syncPromise);
  try {
    return await syncPromise;
  } finally {
    inflightSessionSyncs.delete(uid);
  }
};

export const useAuth = () => {
  const firebaseAuth = getAuth(app);
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const queryClient = useQueryClient();
  const setUser = useUserStore((s) => s.setUser);
  const [isSyncing, setIsSyncing] = useState(true);
  const authSeqRef = useRef(0);

  const handleAuthSuccess = useCallback(
    async (userCred) => {
      const seq = ++authSeqRef.current;
      try {
        const userData = await syncFirebaseSession(userCred);
        if (authSeqRef.current !== seq) return;

        if (!userData) {
          toast.error("Unable to verify your account. Please try again.");
          setIsSyncing(false);
          return;
        }

        setUser(userData);
        window.localStorage.setItem("auth", "true");

        if (window.location.pathname === "/welcome") {
          navigateRef.current("/", { replace: true });
        }
      } catch (error) {
        if (authSeqRef.current !== seq) return;
        console.error("[useAuth] Authentication error:", error);
        const msg =
          error?.status === 0
            ? "Cannot reach server to complete sign-in. Please ensure the server is running."
            : "Authentication failed. Please sign in with Google again.";
        toast.error(msg, { id: "auth-session-error" });
        setUser(null);
        window.localStorage.removeItem("auth");
      } finally {
        if (authSeqRef.current === seq) {
          setIsSyncing(false);
        }
      }
    },
    [setUser],
  );

  useEffect(() => {
    setIsSyncing(true);

    const unsubscribe = onAuthStateChanged(firebaseAuth, (userCred) => {
      if (userCred) {
        handleAuthSuccess(userCred);
      } else {
        authSeqRef.current += 1;
        setUser(null);
        setIsSyncing(false);
        window.localStorage.removeItem("auth");
        queryClient.clear();
      }
    });

    return () => {
      authSeqRef.current += 1;
      unsubscribe();
    };
  }, [firebaseAuth, handleAuthSuccess, queryClient, setUser]);

  return { isSyncing };
};
