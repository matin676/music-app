import { motion } from "framer-motion";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import useUserStore from "@/stores/useUserStore";

const WelcomeBack = () => {
  const navigate = useNavigate();
  const user = useUserStore((state) => state.user);

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate("/");
    }, 2500);

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="h-screen w-full bg-black text-white flex items-center justify-center relative overflow-hidden">
      <div className="studio-grain absolute inset-0 opacity-60 pointer-events-none" />
      <div className="absolute top-[-20%] right-[-20%] w-[50%] h-[50%] bg-teal-500/12 blur-[130px] rounded-full pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        className="z-10 text-center px-6"
      >
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-teal-500 flex items-center justify-center shadow-[0_0_32px_rgba(20,184,166,0.38)]">
          <span className="material-symbols-outlined text-black text-4xl font-bold">
            check
          </span>
        </div>
        <h1 className="font-display text-3xl md:text-5xl font-extrabold mb-3">
          Welcome back, {user?.name?.split(" ")[0] || "Friend"}!
        </h1>
        <p className="text-zinc-400 text-base">
          Taking you to your studio...
        </p>
      </motion.div>
    </div>
  );
};

export default WelcomeBack;
