"use client";

import { use } from "react";
import { notFound } from "next/navigation";
import { useProject } from "@/lib/store/projects";
import ProjectStepperForm from "@/components/project/ProjectStepperForm";

export default function EditProjectPage({params}:{params:Promise<{id:string}>}) {
  const { id } = use(params);
  const project = useProject(id);
  if (!project) notFound();
  return <ProjectStepperForm editingProject={project} />;
}
