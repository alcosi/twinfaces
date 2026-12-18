"use client";

import { ChevronDown, LogOut, User2, UserRound } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";

import { useCurrentUser } from "@/entities/user";
import { useAuthUser } from "@/features/auth";
import { isPopulatedString } from "@/shared/libs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui";

/** Avatar, name and e-mail of the signed-in user, with Profile / Log out. */
export function UserMenu() {
  const domainUser = useCurrentUser();
  const { logout } = useAuthUser();
  const router = useRouter();

  const user = domainUser?.user;
  if (!user) return null;

  function onLogout() {
    logout();
    router.replace("/");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="hover:border-border hover:bg-accent/60 data-[state=open]:border-border data-[state=open]:bg-accent/60 focus-visible:ring-ring flex h-12 w-[236px] cursor-pointer items-center gap-3 rounded-lg border border-transparent px-1 pr-2 text-left transition-colors outline-none focus-visible:ring-2"
        >
          <span className="border-border bg-background flex h-10 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border">
            {isPopulatedString(user.avatar) ? (
              <Image
                src={user.avatar}
                alt={user.fullName ?? "Avatar"}
                width={32}
                height={32}
                unoptimized
                className="h-8 w-8 rounded-full object-cover"
              />
            ) : (
              <UserRound className="text-muted-foreground h-5 w-5" />
            )}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-muted-foreground truncate text-sm font-medium">
              {user.fullName}
            </span>
            {isPopulatedString(user.email) && (
              <span className="text-muted-foreground truncate text-xs">
                {user.email}
              </span>
            )}
          </span>
          <ChevronDown className="text-muted-foreground h-4 w-4 shrink-0" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[236px]">
        <DropdownMenuItem onSelect={() => router.push("/profile")}>
          <User2 className="h-4 w-4" />
          Profile
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onLogout}>
          <LogOut className="h-4 w-4" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
