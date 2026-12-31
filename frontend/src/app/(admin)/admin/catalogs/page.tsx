"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { Edit3, Plus, Trash2 } from "lucide-react";
import { AdminServiceInstance } from "@/Resources/Admin/Services/AdminServices";
import { catalogSchema } from "@/lib/schemas";
import {
  Button,
  Card,
  FieldError,
  Input,
  Modal,
  StatusBadge,
} from "@/components/ui/primitives";
import { SkeletonList } from "@/components/layout/FeedbackStates";

export default function AdminCatalogsPage() {
  const qc = useQueryClient();
  const [newCause, setNewCause] = useState("");
  const [newSkill, setNewSkill] = useState("");
  const [causeErr, setCauseErr] = useState("");
  const [skillErr, setSkillErr] = useState("");

  const [editItem, setEditItem] = useState<{
    kind: "cause" | "skill";
    id: string;
    name: string;
  } | null>(null);

  const causesQuery = useQuery({
    queryKey: ["causes_catalog"],
    queryFn: () => AdminServiceInstance.listCauses({ limit: 100 }),
  });

  const skillsQuery = useQuery({
    queryKey: ["skills_catalog"],
    queryFn: () => AdminServiceInstance.listSkills({ limit: 100 }),
  });

  const createCauseMutation = useMutation({
    mutationFn: (name: string) => AdminServiceInstance.createCause(name),
    onSuccess: () => {
      toast.success("Cause created");
      setNewCause("");
      qc.invalidateQueries({ queryKey: ["causes_catalog"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const createSkillMutation = useMutation({
    mutationFn: (name: string) => AdminServiceInstance.createSkill(name),
    onSuccess: () => {
      toast.success("Skill tag created");
      setNewSkill("");
      qc.invalidateQueries({ queryKey: ["skills_catalog"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({
      kind,
      id,
      name,
    }: {
      kind: "cause" | "skill";
      id: string;
      name: string;
    }) =>
      kind === "cause"
        ? AdminServiceInstance.updateCause(id, { name })
        : AdminServiceInstance.updateSkill(id, { name }),
    onSuccess: (_r, vars) => {
      toast.success(`${vars.kind === "cause" ? "Cause" : "Skill"} updated`);
      setEditItem(null);
      qc.invalidateQueries({ queryKey: ["causes_catalog"] });
      qc.invalidateQueries({ queryKey: ["skills_catalog"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: ({ kind, id }: { kind: "cause" | "skill"; id: string }) =>
      kind === "cause"
        ? AdminServiceInstance.deleteCause(id)
        : AdminServiceInstance.deleteSkill(id),
    onSuccess: (_r, vars) => {
      toast.success(`${vars.kind === "cause" ? "Cause" : "Skill"} deleted`);
      qc.invalidateQueries({ queryKey: ["causes_catalog"] });
      qc.invalidateQueries({ queryKey: ["skills_catalog"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleAddCause(e: FormEvent) {
    e.preventDefault();
    const parsed = catalogSchema.safeParse({ name: newCause });
    if (!parsed.success) {
      setCauseErr(parsed.error.issues[0]?.message ?? "Invalid name");
      return;
    }
    setCauseErr("");
    createCauseMutation.mutate(parsed.data.name);
  }

  function handleAddSkill(e: FormEvent) {
    e.preventDefault();
    const parsed = catalogSchema.safeParse({ name: newSkill });
    if (!parsed.success) {
      setSkillErr(parsed.error.issues[0]?.message ?? "Invalid name");
      return;
    }
    setSkillErr("");
    createSkillMutation.mutate(parsed.data.name);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Causes CRUD */}
      <Card className="p-6">
        <h2 className="text-base font-bold text-foreground">
          Volunteer Causes ({causesQuery.data?.meta.total ?? 0})
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Used to classify opportunities, community requests, and passport
          totals.
        </p>

        <form onSubmit={handleAddCause} className="mt-4 flex gap-2">
          <div className="flex-1">
            <Input
              value={newCause}
              error={Boolean(causeErr)}
              onChange={(e) => {
                setNewCause(e.target.value);
                setCauseErr("");
              }}
              placeholder="Add new cause label..."
            />
            <FieldError message={causeErr} />
          </div>
          <Button type="submit" disabled={createCauseMutation.isPending}>
            <Plus className="size-4" /> Add
          </Button>
        </form>

        <div className="mt-5 space-y-2">
          {causesQuery.isLoading ? (
            <SkeletonList rows={3} />
          ) : (
            (causesQuery.data?.data ?? []).map((cause) => (
              <div
                key={cause.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/60 px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground">
                    {cause.name}
                  </span>
                  <StatusBadge
                    status={cause.isActive ? "ACTIVE" : "CLOSED"}
                    showDot={false}
                  />
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setEditItem({
                        kind: "cause",
                        id: cause.id,
                        name: cause.name,
                      })
                    }
                    className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                  >
                    <Edit3 className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Delete cause "${cause.name}"?`)) {
                        deleteMutation.mutate({ kind: "cause", id: cause.id });
                      }
                    }}
                    className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Skills CRUD */}
      <Card className="p-6">
        <h2 className="text-base font-bold text-foreground">
          Volunteer Skills ({skillsQuery.data?.meta.total ?? 0})
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Tagged on opportunities and displayed automatically on verified
          Impact Passports.
        </p>

        <form onSubmit={handleAddSkill} className="mt-4 flex gap-2">
          <div className="flex-1">
            <Input
              value={newSkill}
              error={Boolean(skillErr)}
              onChange={(e) => {
                setNewSkill(e.target.value);
                setSkillErr("");
              }}
              placeholder="Add new skill tag..."
            />
            <FieldError message={skillErr} />
          </div>
          <Button type="submit" disabled={createSkillMutation.isPending}>
            <Plus className="size-4" /> Add
          </Button>
        </form>

        <div className="mt-5 space-y-2">
          {skillsQuery.isLoading ? (
            <SkeletonList rows={3} />
          ) : (
            (skillsQuery.data?.data ?? []).map((skill) => (
              <div
                key={skill.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/60 px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground">
                    {skill.name}
                  </span>
                  <StatusBadge
                    status={skill.isActive ? "ACTIVE" : "CLOSED"}
                    showDot={false}
                  />
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setEditItem({
                        kind: "skill",
                        id: skill.id,
                        name: skill.name,
                      })
                    }
                    className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                  >
                    <Edit3 className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Delete skill "${skill.name}"?`)) {
                        deleteMutation.mutate({ kind: "skill", id: skill.id });
                      }
                    }}
                    className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      <Modal
        open={Boolean(editItem)}
        onClose={() => setEditItem(null)}
        title={`Rename ${editItem?.kind === "cause" ? "Cause" : "Skill"}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!editItem) return;
            updateMutation.mutate(editItem);
          }}
          className="space-y-4"
        >
          <Input
            value={editItem?.name ?? ""}
            onChange={(e) =>
              setEditItem((prev) =>
                prev ? { ...prev, name: e.target.value } : null,
              )
            }
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditItem(null)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? "Saving..." : "Save Name"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
