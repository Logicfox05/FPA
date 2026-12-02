import React, { useEffect, useState } from "react";
import {
  Shield,
  Users,
  Copy,
  LogOut,
  CircleCheck,
  TriangleAlert,
  RefreshCw,
  MapPinOff,
} from "lucide-react";
import { useAuth } from "../helpers/useAuth";
import { useCircleOverview } from "../helpers/useCircleOverview";
import { useToggleSharing } from "../helpers/useToggleSharing";
import { useLocationSharing } from "../helpers/useLocationSharing";
import { CircleOnboarding } from "../components/CircleOnboarding";
import { MemberCard } from "../components/MemberCard";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { Switch } from "../components/Switch";
import { Spinner } from "../components/Spinner";
import { ThemeModeSwitch } from "../components/ThemeModeSwitch";
import { toast } from "../helpers/toast";
import styles from "./_index.module.css";

function shareSubtitle(
  selfSharing: boolean,
  status: string,
  lastReportedAt: Date | null,
): string {
  if (!selfSharing) {
    return "Off — no one can see your location. Turn on only when you choose to.";
  }
  if (status === "starting") return "On — getting your location…";
  if (status === "active" && lastReportedAt) {
    return `On — your family can see your location. Last updated ${lastReportedAt.toLocaleTimeString()}.`;
  }
  return "On — your family can see your location while this app is open.";
}

export default function IndexPage() {
  const { authState, logout } = useAuth();
  const [live, setLive] = useState(false);

  const overviewQuery = useCircleOverview(live);
  const toggleSharing = useToggleSharing();

  const data = overviewQuery.data;
  const selfSharing = data?.hasCircle ? data.me.sharingEnabled : false;

  useEffect(() => {
    setLive(selfSharing);
  }, [selfSharing]);

  const sharing = useLocationSharing(selfSharing);

  const handleToggle = (checked: boolean) => {
    toggleSharing.mutate(
      { enabled: checked },
      {
        onError: (err) =>
          toast.error(
            err instanceof Error ? err.message : "Couldn't update sharing.",
          ),
      },
    );
  };

  const handleCopyCode = (code: string) => {
    if (!navigator.clipboard) {
      toast.error("Copy isn't available here — select the code manually.");
      return;
    }
    navigator.clipboard.writeText(code).then(
      () => toast.success("Invite code copied"),
      () => toast.error("Couldn't copy — select the code manually."),
    );
  };

  const userName =
    authState.type === "authenticated" ? authState.user.displayName : "";

  return (
    <div className={styles.page}>
      <title>Family Safety Circle</title>
      <header className={styles.topBar}>
        <div className={styles.brand}>
          <span className={styles.brandMark}>
            <Shield size={20} />
          </span>
          <div>
            <h1 className={styles.brandName}>Family Safety Circle</h1>
            {userName ? (
              <span className={styles.greeting}>Signed in as {userName}</span>
            ) : null}
          </div>
        </div>
        <div className={styles.topActions}>
          <ThemeModeSwitch />
          <Button variant="ghost" size="sm" onClick={() => logout()}>
            <LogOut size={16} /> Sign out
          </Button>
        </div>
      </header>

      <main className={styles.main}>
        {overviewQuery.isLoading ? (
          <div className={styles.centerState}>
            <Spinner size="lg" />
            <p>Loading your circle…</p>
          </div>
        ) : overviewQuery.isError ? (
          <div className={styles.centerState}>
            <TriangleAlert size={28} className={styles.errorIcon} />
            <p>We couldn't load your circle.</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => overviewQuery.refetch()}
            >
              <RefreshCw size={15} /> Try again
            </Button>
          </div>
        ) : data && !data.hasCircle ? (
          <div className={styles.onboardingWrap}>
            <CircleOnboarding />
          </div>
        ) : data && data.hasCircle ? (
          <>
            <div className={styles.circleBar}>
              <div className={styles.circleInfo}>
                <span className={styles.circleLabel}>
                  <Users size={14} /> Circle
                </span>
                <span className={styles.circleName}>{data.circle.name}</span>
              </div>
              <button
                type="button"
                className={styles.inviteChip}
                onClick={() => handleCopyCode(data.circle.inviteCode)}
                title="Copy invite code"
              >
                <span className={styles.inviteLabel}>Invite code</span>
                <span className={styles.inviteCode}>
                  {data.circle.inviteCode}
                </span>
                <Copy size={14} />
              </button>
            </div>

            {selfSharing && sharing.status === "error" && sharing.error ? (
              <div className={`${styles.banner} ${styles.bannerError}`} role="alert">
                <MapPinOff size={18} />
                <span>{sharing.error}</span>
              </div>
            ) : null}

            {selfSharing ? (
              <div className={styles.banner} role="status">
                <span className={styles.bannerPulse} />
                <span>
                  You're sharing your location with {data.circle.name}. Everyone
                  here can see where you are.
                </span>
              </div>
            ) : null}

            <section className={styles.shareControl}>
              <div className={styles.shareControlText}>
                <h2 className={styles.shareTitle}>Share my location</h2>
                <p className={styles.shareSubtitle}>
                  {shareSubtitle(
                    selfSharing,
                    sharing.status,
                    sharing.lastReportedAt,
                  )}
                </p>
              </div>
              <Switch
                checked={selfSharing}
                disabled={toggleSharing.isPending}
                onCheckedChange={handleToggle}
                aria-label="Share my location"
              />
            </section>

            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>Your circle</h2>
              <Badge variant="secondary" className={styles.countBadge}>
                <CircleCheck size={13} />{" "}
                {data.members.filter((m) => m.sharingEnabled).length} sharing now
              </Badge>
            </div>

            <div className={styles.memberGrid}>
              {data.members.map((member) => (
                <MemberCard
                  key={member.userId}
                  member={member}
                  avatarUrl={member.avatarUrl}
                />
              ))}
            </div>

            <footer className={styles.consentNote}>
              <Shield size={14} />
              <span>
                Everyone in this circle agreed to share their location. Each
                person can turn sharing off at any time, and location updates
                only happen while the app is open.
              </span>
            </footer>
          </>
        ) : null}
      </main>
    </div>
  );
}
