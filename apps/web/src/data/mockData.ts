import type {
    Document,
    Activity,
  } from "../types";

  export const documents: Document[] = [
    {
      id: "1",
      name: "Company Handbook.pdf",
      type: "PDF",
      size: "2.4 MB",
      status: "Completed",
      uploadedAt: "Today",
      workspace: "General",
    },
    {
      id: "2",
      name: "React Architecture.docx",
      type: "DOCX",
      size: "1.2 MB",
      status: "Completed",
      uploadedAt: "Yesterday",
      workspace: "Development",
    },
    {
      id: "3",
      name: "AI Research Paper.pdf",
      type: "PDF",
      size: "4.8 MB",
      status: "Processing",
      uploadedAt: "Today",
      workspace: "Research",
    },
    {
      id: "4",
      name: "Project Requirements.txt",
      type: "TXT",
      size: "120 KB",
      status: "Completed",
      uploadedAt: "Nov 25",
      workspace: "Development",
    },
  ];

  export const activities: Activity[] = [
    {
      id: "1",
      title: "Company Handbook.pdf uploaded",
      time: "10 minutes ago",
    },
    {
      id: "2",
      title: "AI processed React Architecture.docx",
      time: "1 hour ago",
    },
    {
      id: "3",
      title: "New workspace created",
      time: "Yesterday",
    },
    {
      id: "4",
      title: "AI conversation started",
      time: "Yesterday",
    },
  ];
