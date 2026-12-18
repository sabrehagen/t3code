import type { EnvironmentId, EnvironmentMachineKind } from "@t3tools/contracts";
import { T, useGT } from "gt-react";
import { CheckIcon, EyeIcon, EyeOffIcon, ServerIcon } from "lucide-react";
import { type ReactNode, useState } from "react";

import { useOrderWhileOpen } from "~/hooks/useOrderWhileOpen";
import { cn } from "~/lib/utils";
import { EnvironmentMachineIcon } from "../EnvironmentMachineIcon";
import { Button } from "../ui/button";
import { Menu, MenuItem, MenuPopup, MenuSearchInput, MenuSeparator, MenuTrigger } from "../ui/menu";
import { SidebarHeaderIconButton } from "./SidebarThreadHeader";

const SEARCH_THRESHOLD = 6;

export interface SidebarEnvironmentScopeItem {
  readonly environmentId: EnvironmentId;
  readonly label: string;
}

function EnvironmentScopeRowIcon(props: {
  readonly state: "none" | "selected" | "excluded";
  readonly children: ReactNode;
}) {
  return (
    <span className="relative flex shrink-0">
      {props.children}
      {props.state === "selected" ? (
        <span className="pointer-events-none absolute -right-1 -bottom-1 grid size-3 place-items-center rounded-full bg-primary ring-2 ring-popover">
          <CheckIcon className="size-2 text-primary-foreground" strokeWidth={4} aria-hidden />
        </span>
      ) : props.state === "excluded" ? (
        <span className="pointer-events-none absolute -right-1 -bottom-1 grid size-3.5 place-items-center rounded-full bg-muted ring-2 ring-popover">
          <EyeOffIcon className="size-2.5 text-foreground/80" strokeWidth={2.5} aria-hidden />
        </span>
      ) : null}
    </span>
  );
}

export interface SidebarEnvironmentScopeMenuProps {
  readonly environments: readonly SidebarEnvironmentScopeItem[];
  readonly selectedEnvironments: readonly SidebarEnvironmentScopeItem[];
  readonly excludedEnvironmentIds: ReadonlySet<EnvironmentId>;
  readonly primaryEnvironmentId: EnvironmentId | null;
  readonly environmentMachineById: ReadonlyMap<EnvironmentId, EnvironmentMachineKind>;
  readonly onSoloEnvironment: (environmentId: EnvironmentId) => void;
  readonly onToggleEnvironmentSelection: (environmentId: EnvironmentId) => void;
  readonly onToggleExcludedEnvironment: (environmentId: EnvironmentId) => void;
  readonly onClearFilter: () => void;
}

/**
 * Isolated sidebar environment scope dropdown. Matches the project filter's
 * interaction grammar: click solos, Shift+click multi-selects, Alt+click or
 * the row button excludes.
 */
export function SidebarEnvironmentScopeMenu({
  environments,
  selectedEnvironments,
  excludedEnvironmentIds,
  primaryEnvironmentId,
  environmentMachineById,
  onSoloEnvironment,
  onToggleEnvironmentSelection,
  onToggleExcludedEnvironment,
  onClearFilter,
}: SidebarEnvironmentScopeMenuProps) {
  const gt = useGT();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const orderedEnvironments = useOrderWhileOpen(
    environments,
    (environment) => environment.environmentId,
    open,
  );
  const filterActive = selectedEnvironments.length < environments.length;
  const showSearch = orderedEnvironments.length >= SEARCH_THRESHOLD;
  const normalizedQuery = showSearch ? query.trim().toLocaleLowerCase() : "";
  const visibleEnvironments =
    normalizedQuery.length === 0
      ? orderedEnvironments
      : orderedEnvironments.filter((environment) =>
          environment.label.toLocaleLowerCase().includes(normalizedQuery),
        );

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) setQuery("");
  };

  return (
    <Menu open={open} onOpenChange={handleOpenChange}>
      <MenuTrigger
        render={
          <SidebarHeaderIconButton
            label={
              filterActive
                ? gt`Environments: ${{
                    environments: selectedEnvironments
                      .map((environment) => environment.label)
                      .join(", "),
                  }}`
                : gt`Environments`
            }
          />
        }
      >
        {filterActive ? (
          <span className="relative flex shrink-0">
            {selectedEnvironments.length > 1 ? (
              <span className="flex shrink-0">
                {selectedEnvironments.slice(0, 2).map((environment, index) => (
                  <span
                    key={environment.environmentId}
                    className={
                      index === 0
                        ? "flex"
                        : "-ml-1 flex rounded-[25%] bg-sidebar ring-2 ring-sidebar"
                    }
                  >
                    <EnvironmentMachineIcon
                      aria-hidden
                      kind={environmentMachineById.get(environment.environmentId) ?? "server"}
                      className="size-3.5"
                    />
                  </span>
                ))}
              </span>
            ) : selectedEnvironments[0] ? (
              <EnvironmentMachineIcon
                aria-hidden
                kind={environmentMachineById.get(selectedEnvironments[0].environmentId) ?? "server"}
                className="size-4"
              />
            ) : (
              <ServerIcon aria-hidden className="size-4 opacity-60" />
            )}
            <span
              aria-hidden
              className="pointer-events-none absolute -right-0.5 -bottom-0.5 size-2 rounded-full bg-primary ring-2 ring-sidebar"
            />
          </span>
        ) : (
          <ServerIcon className="size-4" />
        )}
      </MenuTrigger>
      <MenuPopup
        aria-label={gt`Environments`}
        align="start"
        collisionAvoidance={{ side: "flip", align: "shift" }}
        className="w-[min(18rem,var(--available-width))]"
        finalFocus={(closeType) => closeType === "keyboard"}
      >
        {showSearch ? (
          <MenuSearchInput
            aria-label={gt`Search environments`}
            placeholder={gt`Search environments...`}
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
          />
        ) : null}
        {normalizedQuery.length === 0 ? (
          <>
            <MenuItem
              onClick={() => {
                onClearFilter();
              }}
            >
              <EnvironmentScopeRowIcon state={!filterActive ? "selected" : "none"}>
                <ServerIcon aria-hidden className="size-4 shrink-0" />
              </EnvironmentScopeRowIcon>
              <span className="min-w-0 flex-1 truncate text-sm">
                <T>All environments</T>
              </span>
              <span className="ml-auto size-7 shrink-0 sm:size-6" />
            </MenuItem>
            <MenuSeparator />
          </>
        ) : null}
        {visibleEnvironments.length === 0 ? (
          <div className="p-2 text-center text-base text-muted-foreground sm:text-sm">
            <T>No matching environments.</T>
          </div>
        ) : (
          visibleEnvironments.map((environment) => {
            const isExcluded = excludedEnvironmentIds.has(environment.environmentId);
            const isSelected = filterActive && !isExcluded;
            const canExclude = isExcluded || selectedEnvironments.length > 1;
            const machineKind = environmentMachineById.get(environment.environmentId) ?? "server";
            return (
              <MenuItem
                key={environment.environmentId}
                closeOnClick={false}
                data-excluded={isExcluded ? "" : undefined}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" && event.key !== " ") return;
                  if (event.altKey) {
                    event.preventDefault();
                    event.stopPropagation();
                    onToggleExcludedEnvironment(environment.environmentId);
                    return;
                  }
                  if (event.shiftKey) {
                    event.preventDefault();
                    event.stopPropagation();
                    onToggleEnvironmentSelection(environment.environmentId);
                  }
                }}
                onClick={(event) => {
                  if (event.altKey) {
                    onToggleExcludedEnvironment(environment.environmentId);
                    return;
                  }
                  if (event.shiftKey || event.metaKey || event.ctrlKey) {
                    onToggleEnvironmentSelection(environment.environmentId);
                    return;
                  }
                  onSoloEnvironment(environment.environmentId);
                  handleOpenChange(false);
                }}
              >
                <EnvironmentScopeRowIcon
                  state={isSelected ? "selected" : isExcluded ? "excluded" : "none"}
                >
                  <EnvironmentMachineIcon
                    aria-hidden
                    kind={machineKind}
                    className={cn("size-4 shrink-0", isExcluded && "opacity-60")}
                  />
                </EnvironmentScopeRowIcon>
                <span className="flex min-w-0 flex-1 items-center gap-1.5">
                  <span
                    className={cn(
                      "min-w-0 truncate text-sm",
                      isExcluded && "text-muted-foreground line-through",
                    )}
                  >
                    {environment.label}
                  </span>
                  {environment.environmentId === primaryEnvironmentId ? (
                    <span className="shrink-0 text-xs text-muted-foreground">
                      <T>This machine</T>
                    </span>
                  ) : null}
                </span>
                <span
                  className={cn(
                    "ml-auto flex shrink-0 items-center",
                    !isExcluded &&
                      "pointer-fine:invisible pointer-fine:in-data-highlighted:visible pointer-fine:focus-within:visible",
                  )}
                >
                  <Button
                    size="icon-xs"
                    variant="ghost-muted"
                    tabIndex={-1}
                    disabled={!canExclude}
                    aria-label={
                      isExcluded
                        ? gt`Show ${{ environment: environment.label }}`
                        : gt`Hide ${{ environment: environment.label }}`
                    }
                    title={
                      isExcluded
                        ? gt`Show ${{ environment: environment.label }}`
                        : !canExclude
                          ? gt`Keep at least one environment visible`
                          : gt`Hide ${{ environment: environment.label }}`
                    }
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      if (canExclude) {
                        onToggleExcludedEnvironment(environment.environmentId);
                      }
                    }}
                  >
                    {isExcluded ? (
                      <EyeIcon className="size-3.5" />
                    ) : (
                      <EyeOffIcon className="size-3.5" />
                    )}
                  </Button>
                </span>
              </MenuItem>
            );
          })
        )}
      </MenuPopup>
    </Menu>
  );
}
