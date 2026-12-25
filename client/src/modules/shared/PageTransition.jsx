import { motion } from "framer-motion";
import { PAGE_TRANSITION } from "@/utils/motion";

const PageTransition = ({ children, className = "" }) => (
  <motion.div
    variants={PAGE_TRANSITION}
    initial="initial"
    animate="animate"
    exit="exit"
    className={`w-full min-h-full bg-black ${className}`}
  >
    {children}
  </motion.div>
);

export default PageTransition;
