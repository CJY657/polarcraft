import { useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";

import { PersistentHeader } from "@/components/shared";
import { useOptionalAuth } from "@/contexts/AuthContext";
import {
  BasicCourseModule,
  type CustomSproutProposal,
  type PolarcraftUserProfile,
} from "@/feature/basic-course";

export default function BasicCoursePage() {
  const navigate = useNavigate();
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;

  const currentUser = useMemo<PolarcraftUserProfile | null>(() => {
    if (!user) return null;
    const role: PolarcraftUserProfile["role"] =
      user.role === "admin"
        ? "admin"
        : user.user_type === "teacher"
          ? "teacher"
          : "student";

    return {
      id: user.id,
      username: user.nickname || user.real_name || user.username,
      role,
      registeredAt: user.created_at,
    };
  }, [
    user?.id,
    user?.username,
    user?.nickname,
    user?.real_name,
    user?.role,
    user?.user_type,
    user?.created_at,
  ]);

  const mediaBaseUrl = useMemo(
    () => (typeof window !== "undefined" ? window.location.origin : "https://polarcraft.fun"),
    [],
  );

  const handlePublishToVirtualLab = useCallback(
    (proposal: CustomSproutProposal) => {
      navigate("/lab/explore", {
        state: { sproutProposal: proposal },
      });
    },
    [navigate],
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#fffaf0]">
      <PersistentHeader
        moduleKey="basicCourse"
        variant="glass"
        showBreadcrumb={false}
      />
      <main className="min-w-0 flex-1">
        <BasicCourseModule
          standalone={false}
          mediaBaseUrl={mediaBaseUrl}
          currentUser={currentUser}
          onPublishToVirtualLab={handlePublishToVirtualLab}
        />
      </main>
    </div>
  );
}
