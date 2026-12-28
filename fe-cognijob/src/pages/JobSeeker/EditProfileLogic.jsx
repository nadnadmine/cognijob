import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import EditProfileForm from "./EditProfileForm";
import {
  fetchUserProfile,
  updateUserProfile,
  uploadUserPhoto,
  uploadUserCV,
  deleteUserCV,
} from "../../services/userServices";

const safeParse = (data) => {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  try {
    return JSON.parse(data);
  } catch {
    if (typeof data === "string") return data.split(",").map((s) => s.trim()).filter(Boolean);
    return [];
  }
};

const EMPTY_PROFILE = {
  fullName: "",
  location: "",
  whatsappNumber: "",
  portfolioLink: "",
  email: "",
  photoUrl: null,
  cvUrl: null,
  cvFileName: "",
  cvUploadedAt: "",
  skills: [],
  interests: [],
  workExperiences: [],
  achievements: [],
  volunteering: [],
};

export default function EditProfileLogic() {
  const navigate = useNavigate();
  const [initialData, setInitialData] = useState(null);
  const [hadInitialCv, setHadInitialCv] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoading(true);
        const res = await fetchUserProfile();

        if (res.data?.success) {
          const userData = res.data.data;
          const profileData = userData.profile || {};
          const workExps = safeParse(profileData.workExperience);
          const vols = safeParse(profileData.organizationExperience).map((v) => ({
            ...v,
            organization: v.organization || v.name || "",
          }));

          setHadInitialCv(Boolean(profileData.cvUrl));

          setInitialData({
            fullName: userData.name || "",
            location: userData.location || "",
            whatsappNumber: userData.whatsappNumber || "",
            portfolioLink: profileData.portfolioLink || "",
            email: userData.email || "",
            photoUrl: userData.photoUrl || null,
            cvUrl: profileData.cvUrl || null,
            cvFileName: profileData.cvFileName || "",
            cvUploadedAt: profileData.cvUploadedAt
              ? `Diunggah ${new Date(profileData.cvUploadedAt).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}`
              : "",
            skills: safeParse(profileData.skills),
            interests: safeParse(profileData.interests),
            workExperiences: workExps,
            achievements: safeParse(profileData.awards),
            volunteering: vols,
          });
        } else {
          setInitialData(EMPTY_PROFILE);
        }
      } catch {
        setInitialData(EMPTY_PROFILE);
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  const handleSave = async (formData) => {
    try {
      setSaving(true);
      setSaveError("");

      const nameParts = formData.fullName.trim().split(/\s+/);
      const firstName = nameParts[0] || "";
      const lastName = nameParts.slice(1).join(" ") || "";

      const cleanedVolunteering = formData.volunteering.map((v) => ({
        organization: v.organization || v.name || "",
        role: v.role || "",
        description: v.description || "",
      }));

      const cleanedAchievements = formData.achievements.map((a) => ({
        title: a.title || "",
        year: a.year || "",
        organizer: a.organizer || "",
      }));

      const cleanedExperiences = formData.workExperiences.map((w) => ({
        position: w.position || "",
        company: w.company || "",
        type: w.type || "",
        period: w.period || "",
        description: w.description || "",
      }));

      const textPayload = {
        ...(firstName ? { firstName } : {}),
        ...(lastName ? { lastName } : {}),
        location: formData.location.trim() || null,
        whatsappNumber: formData.whatsappNumber.trim() || null,
        portfolioLink: formData.portfolioLink.trim() || null,
        skills: JSON.stringify(formData.skills),
        interests: JSON.stringify(formData.interests),
        workExperience: JSON.stringify(cleanedExperiences),
        awards: JSON.stringify(cleanedAchievements),
        organizationExperience: JSON.stringify(cleanedVolunteering),
      };

      const apiCalls = [updateUserProfile(textPayload)];

      if (formData.photoFile) {
        const photoData = new FormData();
        photoData.append("photo", formData.photoFile);
        apiCalls.push(uploadUserPhoto(photoData));
      }

      if (formData.cvFile) {
        const cvData = new FormData();
        cvData.append("cv", formData.cvFile);
        apiCalls.push(uploadUserCV(cvData));
      } else if (hadInitialCv && !formData.cvFileName) {
        apiCalls.push(deleteUserCV());
      }

      await Promise.all(apiCalls);
      setShowSuccess(true);
    } catch (err) {
      const detail = err?.response?.data;
      const firstErr = detail?.details?.fieldErrors
        ? Object.values(detail.details.fieldErrors).flat()[0]
        : null;
      setSaveError(firstErr || detail?.message || "Terjadi kesalahan saat menyimpan data.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 max-w-5xl animate-pulse">
        <div className="h-7 bg-gray-200 rounded w-40 mb-2" />
        <div className="h-4 bg-gray-100 rounded w-80 mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-48 bg-gray-100 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <EditProfileForm
      initialData={initialData}
      saving={saving}
      saveError={saveError}
      showSuccess={showSuccess}
      showCancelModal={showCancelModal}
      onSave={handleSave}
      onBatal={() => setShowCancelModal(true)}
      onSuccessClose={() => {
        setShowSuccess(false);
        navigate("/jobseeker/profile");
      }}
      onCancelConfirm={() => navigate("/jobseeker/profile")}
      onCancelBack={() => setShowCancelModal(false)}
    />
  );
}
