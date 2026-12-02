import React, { useState } from "react";
import { Users, UserPlus, Shield, Copy } from "lucide-react";
import { Input } from "./Input";
import { Button } from "./Button";
import { Checkbox } from "./Checkbox";
import { Spinner } from "./Spinner";
import { useCreateCircle } from "../helpers/useCreateCircle";
import { useJoinCircle } from "../helpers/useJoinCircle";
import { toast } from "../helpers/toast";
import styles from "./CircleOnboarding.module.css";

type Mode = "create" | "join";

interface Props {
  className?: string;
}

export const CircleOnboarding = ({ className }: Props) => {
  const [mode, setMode] = useState<Mode>("create");

  const [circleName, setCircleName] = useState("");
  const [createRelationship, setCreateRelationship] = useState("");
  const [createConsent, setCreateConsent] = useState(false);

  const [inviteCode, setInviteCode] = useState("");
  const [joinRelationship, setJoinRelationship] = useState("");
  const [joinConsent, setJoinConsent] = useState(false);

  const createCircle = useCreateCircle();
  const joinCircle = useJoinCircle();

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!createConsent) return;
    createCircle.mutate(
      {
        name: circleName.trim(),
        relationship: createRelationship.trim() || undefined,
      },
      {
        onSuccess: (res) => {
          toast.success(
            `Circle created. Invite code: ${res.inviteCode}`,
          );
        },
        onError: (err) =>
          toast.error(
            err instanceof Error ? err.message : "Couldn't create the circle.",
          ),
      },
    );
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinConsent) return;
    joinCircle.mutate(
      {
        inviteCode: inviteCode.trim().toUpperCase(),
        relationship: joinRelationship.trim() || undefined,
      },
      {
        onSuccess: (res) =>
          toast.success(
            res.alreadyMember
              ? `You're already in ${res.circleName}.`
              : `Joined ${res.circleName}.`,
          ),
        onError: (err) =>
          toast.error(
            err instanceof Error ? err.message : "Couldn't join the circle.",
          ),
      },
    );
  };

  return (
    <div className={`${styles.wrapper} ${className || ""}`}>
      <div className={styles.intro}>
        <span className={styles.introMark}>
          <Shield size={22} />
        </span>
        <h2 className={styles.introTitle}>Set up your family circle</h2>
        <p className={styles.introText}>
          A circle is your family's private group. Start a new one and invite
          your family, or join an existing circle with its invite code. Everyone
          chooses when to share their location — it's never automatic.
        </p>
      </div>

      <div className={styles.modeTabs} role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "create"}
          className={`${styles.modeTab} ${mode === "create" ? styles.modeTabActive : ""}`}
          onClick={() => setMode("create")}
        >
          <Users size={16} /> Start a circle
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "join"}
          className={`${styles.modeTab} ${mode === "join" ? styles.modeTabActive : ""}`}
          onClick={() => setMode("join")}
        >
          <UserPlus size={16} /> Join a circle
        </button>
      </div>

      {mode === "create" ? (
        <form className={styles.form} onSubmit={handleCreate}>
          <label className={styles.field}>
            <span className={styles.label}>Circle name</span>
            <Input
              placeholder="The Sharma Family"
              value={circleName}
              maxLength={60}
              onChange={(e) => setCircleName(e.target.value)}
              required
            />
          </label>
          <label className={styles.field}>
            <span className={styles.label}>Your role (optional)</span>
            <Input
              placeholder="e.g. Dad, Mom, Son"
              value={createRelationship}
              maxLength={40}
              onChange={(e) => setCreateRelationship(e.target.value)}
            />
          </label>
          <label className={styles.consentRow}>
            <Checkbox
              checked={createConsent}
              onChange={(e) => setCreateConsent(e.target.checked)}
            />
            <span>
              I understand my location is only shared when I turn sharing on, and
              everyone in the circle can see when I'm sharing.
            </span>
          </label>
          <Button
            type="submit"
            disabled={!createConsent || !circleName.trim() || createCircle.isPending}
          >
            {createCircle.isPending ? (
              <>
                <Spinner size="sm" /> Creating…
              </>
            ) : (
              "Create circle"
            )}
          </Button>
        </form>
      ) : (
        <form className={styles.form} onSubmit={handleJoin}>
          <label className={styles.field}>
            <span className={styles.label}>Invite code</span>
            <Input
              placeholder="e.g. K7PQ3RM"
              value={inviteCode}
              maxLength={16}
              autoCapitalize="characters"
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              className={styles.codeInput}
              required
            />
          </label>
          <label className={styles.field}>
            <span className={styles.label}>Your role (optional)</span>
            <Input
              placeholder="e.g. Daughter, Grandma"
              value={joinRelationship}
              maxLength={40}
              onChange={(e) => setJoinRelationship(e.target.value)}
            />
          </label>
          <label className={styles.consentRow}>
            <Checkbox
              checked={joinConsent}
              onChange={(e) => setJoinConsent(e.target.checked)}
            />
            <span>
              I'm joining this circle by choice and agree to share my location
              with it only when I turn sharing on.
            </span>
          </label>
          <Button
            type="submit"
            disabled={!joinConsent || !inviteCode.trim() || joinCircle.isPending}
          >
            {joinCircle.isPending ? (
              <>
                <Spinner size="sm" /> Joining…
              </>
            ) : (
              "Join circle"
            )}
          </Button>
        </form>
      )}
    </div>
  );
};
