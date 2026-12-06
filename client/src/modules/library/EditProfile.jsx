import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

import useUserStore from "@/stores/useUserStore";
import { usersApi, uploadApi } from "@/services/api";
import SEO from "@/modules/shared/SEO";
import GlassInput from "@/modules/shared/GlassInput";
import GlassButton from "@/modules/shared/GlassButton";

export default function EditProfile() {
  const navigate = useNavigate();
  const { user, updateUser } = useUserStore();

  const [imageURL, setImageURL] = useState("");
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (user) {
      setUserName(user.name || "");
      setUserEmail(user.email || "");
      setImageURL(user.imageURL || user.photoURL || "");
    }
  }, [user]);

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const response = await uploadApi.uploadImage(file);
      setImageURL(response.secure_url);
      toast.success("Profile photo uploaded");
    } catch {
      toast.error("Error uploading image");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteImage = async () => {
    if (!imageURL) return;
    try {
      if (imageURL.includes("res.cloudinary.com")) {
        await uploadApi.deleteAsset(imageURL, "image");
      }
    } catch {
      // Non-fatal cleanup error
    } finally {
      setImageURL("");
      toast.success("Image removed");
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!userName.trim()) {
      toast.error("Display name is required");
      return;
    }

    setIsLoading(true);
    const updatedUserData = {
      name: userName.trim(),
      imageURL: imageURL || "/logo192.png",
    };

    try {
      const res = await usersApi.updateProfile(user?._id, updatedUserData);
      if (res && res.success) {
        updateUser(updatedUserData);
        toast.success("Profile updated");
        navigate("/userprofile");
      } else {
        throw new Error("Update failed");
      }
    } catch {
      toast.error("Failed to update profile");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full min-h-full flex flex-col items-center justify-center p-6 bg-[#09090d] relative overflow-hidden">
      <SEO
        title="Edit Profile"
        description="Update your personal information and profile picture."
      />

      <motion.form
        onSubmit={handleSave}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg bg-[#12121a] border border-white/[0.08] shadow-2xl rounded-3xl p-8 flex flex-col items-center gap-7"
      >
        <h2 className="font-display text-2xl font-bold text-white">
          Edit Profile
        </h2>

        <div className="relative group">
          <div className="w-36 h-36 rounded-full overflow-hidden border-2 border-white/15 shadow-xl relative bg-[#181822]">
            {isUploading ? (
              <div className="w-full h-full flex items-center justify-center">
                <div className="w-7 h-7 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <img
                src={imageURL || "/logo192.png"}
                className="w-full h-full object-cover"
                alt="Profile avatar"
                referrerPolicy="no-referrer"
              />
            )}
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
              <span className="material-symbols-outlined text-white text-2xl">
                edit
              </span>
            </div>
          </div>

          <label
            htmlFor="profile-pic"
            className="absolute inset-0 cursor-pointer rounded-full"
          >
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
              id="profile-pic"
            />
          </label>

          {imageURL && imageURL !== "/logo192.png" && (
            <button
              type="button"
              className="absolute bottom-0 right-0 p-2 bg-red-500/85 hover:bg-red-500 text-white rounded-full shadow-lg transition-all"
              onClick={handleDeleteImage}
              title="Remove image"
            >
              <span className="material-symbols-outlined text-sm">delete</span>
            </button>
          )}
        </div>

        <div className="w-full flex flex-col gap-4">
          <GlassInput
            placeholder="Display Name"
            value={userName}
            onChange={(e) => setUserName(e.target.value)}
            icon={({ className }) => (
              <span className={`material-symbols-outlined ${className}`}>
                person
              </span>
            )}
          />

          <GlassInput
            placeholder="Email Address (Google-managed)"
            value={userEmail}
            type="email"
            disabled
            title="Email is managed via your Google account"
            className="opacity-65 cursor-not-allowed"
            icon={({ className }) => (
              <span className={`material-symbols-outlined ${className}`}>
                mail
              </span>
            )}
          />
        </div>

        <div className="flex gap-3 w-full mt-1">
          <NavLink to="/userprofile" className="flex-1">
            <GlassButton type="button" variant="secondary" className="w-full">
              Cancel
            </GlassButton>
          </NavLink>
          <div className="flex-1">
            <GlassButton
              type="submit"
              className="w-full"
              disabled={isLoading || isUploading}
            >
              {isLoading ? "Saving..." : "Save Changes"}
            </GlassButton>
          </div>
        </div>
      </motion.form>
    </div>
  );
}
