import { useState, useCallback } from "react";
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { app } from "@/config/firebase.config";
import useUserStore from "@/stores/useUserStore";
import { syncFirebaseSession } from "./useAuth";

const mapAuthError = (error) => {
  switch (error?.code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return null;
    case "auth/popup-blocked":
      return "Pop-up was blocked by your browser. Please allow pop-ups to continue with Google.";
    case "auth/network-request-failed":
      return "Network error. Please check your connection and try again.";
    case "auth/user-disabled":
      return "This Google account has been disabled.";
    default:
      return error?.message || "Google sign-in failed. Please try again.";
  }
};

export const useGoogleAuth = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const setUser = useUserStore((s) => s.setUser);

  const signInWithGoogle = useCallback(
    async ({ onSuccess } = {}) => {
      setIsLoading(true);
      setError("");

      try {
        const firebaseAuth = getAuth(app);
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });

        const userCredential = await signInWithPopup(firebaseAuth, provider);
        if (!userCredential?.user) return null;

        const userData = await syncFirebaseSession(userCredential.user);
        setUser(userData);
        window.localStorage.setItem("auth", "true");
        toast.success("Signed in with Google", { id: "google-signin-success" });

        await onSuccess?.(userData);
        return userData;
      } catch (err) {
        const friendly = mapAuthError(err);
        if (friendly) {
          setError(friendly);
          toast.error(friendly);
        }
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [setUser],
  );

  const signOutUser = useCallback(async () => {
    try {
      const firebaseAuth = getAuth(app);
      await signOut(firebaseAuth);
      setUser(null);
      window.localStorage.removeItem("auth");
      queryClient.clear();
    } catch (err) {
      console.error("Sign out error:", err);
      toast.error("Failed to sign out");
    }
  }, [queryClient, setUser]);

  return {
    signInWithGoogle,
    signOutUser,
    isLoading,
    error,
  };
};

export default useGoogleAuth;
