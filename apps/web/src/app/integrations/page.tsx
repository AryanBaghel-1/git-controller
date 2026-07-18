"use client";

import { ExternalLink, Check, X } from "lucide-react";
import { motion } from "framer-motion";

const integrations = [
  {
    name: "GitHub",
    description: "Connect to GitHub to sync repositories, pull requests, and issues.",
    icon: "GH",
    gradient: "from-gray-700 to-gray-900",
    connected: true,
    account: "aryan-baghel",
    url: "https://github.com",
  },
  {
    name: "GitLab",
    description: "Integrate with GitLab for CI/CD pipelines and merge requests.",
    icon: "GL",
    gradient: "from-orange-600 to-red-600",
    connected: false,
    account: null,
    url: "https://gitlab.com",
  },
  {
    name: "Bitbucket",
    description: "Link Bitbucket repositories and manage team workflows.",
    icon: "BB",
    gradient: "from-blue-600 to-blue-800",
    connected: false,
    account: null,
    url: "https://bitbucket.org",
  },
  {
    name: "Azure DevOps",
    description: "Connect Azure Repos for enterprise Git workflows and CI.",
    icon: "AZ",
    gradient: "from-sky-500 to-blue-600",
    connected: false,
    account: null,
    url: "https://dev.azure.com",
  },
];

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const item = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: "easeOut" as const },
  },
};

export default function IntegrationsPage() {
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="mx-auto max-w-4xl space-y-6"
    >
      {/* Header */}
      <motion.div variants={item}>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Integrations
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Connect your Git hosting providers for seamless sync and management.
        </p>
      </motion.div>

      {/* Integration Cards */}
      <motion.div
        variants={container}
        className="grid grid-cols-1 gap-4 md:grid-cols-2"
      >
        {integrations.map((integration) => (
          <motion.div
            key={integration.name}
            variants={item}
            className="group relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-zinc-900/50 p-5 transition-all duration-300 hover:border-zinc-700/60 hover:shadow-lg hover:shadow-black/20"
          >
            {/* Hover gradient */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

            <div className="relative space-y-4">
              {/* Header */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${integration.gradient} text-xs font-bold text-white shadow-lg`}
                  >
                    {integration.icon}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      {integration.name}
                    </h3>
                    {integration.connected ? (
                      <p className="flex items-center gap-1 text-xs text-emerald-400">
                        <Check size={11} />
                        Connected as {integration.account}
                      </p>
                    ) : (
                      <p className="flex items-center gap-1 text-xs text-zinc-500">
                        <X size={11} />
                        Not connected
                      </p>
                    )}
                  </div>
                </div>

                <a
                  href={integration.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg p-1.5 text-zinc-600 transition-colors hover:bg-zinc-800 hover:text-zinc-400"
                >
                  <ExternalLink size={14} />
                </a>
              </div>

              {/* Description */}
              <p className="text-xs leading-relaxed text-zinc-500">
                {integration.description}
              </p>

              {/* Action */}
              <button
                className={`w-full rounded-xl py-2 text-xs font-medium transition-colors ${
                  integration.connected
                    ? "bg-zinc-800/60 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-300"
                    : "bg-blue-600 text-white hover:bg-blue-500"
                }`}
              >
                {integration.connected ? "Disconnect" : "Connect"}
              </button>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </motion.div>
  );
}
