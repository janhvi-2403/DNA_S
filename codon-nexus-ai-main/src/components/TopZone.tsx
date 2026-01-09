import { useState } from "react";
import { User, Settings, LogOut, FolderOpen, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const TopZone = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showProjects, setShowProjects] = useState(false);

  const projects = [
    { id: 1, name: "GFP Optimization", date: "2024-01-15", status: "recent" },
    { id: 2, name: "Insulin Expression", date: "2024-01-10", status: "archived" },
    { id: 3, name: "Antibody Heavy Chain", date: "2024-01-05", status: "recent" },
  ];

  return (
    <div className="zone-top">
      <div className="glass-panel p-4 flex items-center justify-between">
        {/* Logo & Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-orb rounded-lg flex items-center justify-center">
            <span className="text-white font-heading font-bold">C</span>
          </div>
          <div>
            <h1 className="font-heading text-xl font-bold holo-text">
              Codon Context AI
            </h1>
            <p className="text-xs text-muted-foreground">
              Virtual Gene Optimization Lab
            </p>
          </div>
        </div>

        {/* Navigation & User */}
        <div className="flex items-center gap-4">
          {/* Projects */}
          <div className="relative">
            <Button
              onClick={() => setShowProjects(!showProjects)}
              className="btn-secondary"
            >
              <FolderOpen className="w-4 h-4 mr-2" />
              Projects
            </Button>

            {showProjects && (
              <div className="absolute top-12 right-0 w-80 glass-panel p-4 z-50 animate-scale-in">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-heading text-sm font-semibold">Saved Projects</h3>
                  <Button size="sm" className="btn-primary">
                    <Plus className="w-3 h-3" />
                  </Button>
                </div>
                
                <div className="grid grid-cols-3 gap-2">
                  {projects.map(project => (
                    <div
                      key={project.id}
                      className={`
                        glass-panel p-3 cursor-pointer transition-all duration-200
                        hover:scale-105 hover:glow-cyan
                        ${project.status === 'recent' ? 'border-cyan-500/50' : 'border-gray-500/30'}
                      `}
                    >
                      <div className="w-full h-16 bg-gradient-to-br from-cyan-500/20 to-purple-500/20 rounded mb-2 flex items-center justify-center">
                        <span className="text-2xl">🧬</span>
                      </div>
                      <h4 className="text-xs font-medium truncate">{project.name}</h4>
                      <p className="text-xs text-muted-foreground">{project.date}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* User Profile */}
          {isLoggedIn ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button className="btn-secondary p-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-gradient-orb rounded-full flex items-center justify-center glow-cyan">
                      <User className="w-4 h-4 text-white" />
                    </div>
                    <span className="text-sm">Dr. Smith</span>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="glass-panel border-cyan-500/30">
                <DropdownMenuItem>
                  <Settings className="w-4 h-4 mr-2" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setIsLoggedIn(false)}>
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button 
              onClick={() => setIsLoggedIn(true)}
              className="btn-primary"
            >
              Login / Sign Up
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};