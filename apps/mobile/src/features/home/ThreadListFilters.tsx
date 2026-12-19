import { useGT } from "gt-react-native";
import { Pressable, ScrollView } from "react-native";
import { SymbolView } from "../../components/ui/AppSymbol";
import { Chip } from "../../components/ui/Chip";
import { ListFilterMenu } from "../layout/workspace/ListFilterMenu";
import { useAppearancePreferences } from "../settings/appearance/AppearancePreferencesProvider";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type {
  HomeListFilterMenuEnvironment,
  HomeListFilterMenuProject,
} from "./home-list-filter-menu";

export function ThreadListFilters(props: {
  readonly environments: ReadonlyArray<HomeListFilterMenuEnvironment>;
  readonly projects: ReadonlyArray<HomeListFilterMenuProject>;
  readonly selectedEnvironmentId: EnvironmentId | null;
  readonly selectedProjectKey: string | null;
  readonly excludedProjectKeys?: ReadonlyArray<string>;
  readonly onEnvironmentChange: (environmentId: EnvironmentId | null) => void;
  readonly onProjectChange: (projectKey: string | null) => void;
  readonly onToggleExcludedProject?: (projectKey: string) => void;
  readonly selectionActive?: boolean;
  readonly onToggleSelectionMode?: () => void;
  /** List padding the scroller bleeds through so pills start where row content does. */
  readonly gutter: number;
}) {
  const gt = useGT();
  const { themeAppearance } = useAppearancePreferences();
  const selectedEnvironment = props.environments.find(
    (environment) => environment.environmentId === props.selectedEnvironmentId,
  );
  const selectedProject = props.projects.find(
    (project) => project.key === props.selectedProjectKey,
  );
  const excludedProjectKeySet = new Set(props.excludedProjectKeys ?? []);
  const excludedProjects = props.projects.filter((project) =>
    excludedProjectKeySet.has(project.key),
  );
  const projectLabel =
    selectedProject?.label ??
    (excludedProjects.length === 1
      ? gt`All except ${{ project: excludedProjects[0]!.label }}`
      : excludedProjects.length > 1
        ? gt`Excluding ${{ count: excludedProjects.length }}`
        : gt`All projects`);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -props.gutter, overflow: "visible" }}
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 2, paddingBottom: 10, gap: 8 }}
    >
      <ListFilterMenu
        label={selectedEnvironment?.label ?? gt`All environments`}
        selectionIcon={selectedEnvironment?.icon}
        accessibilityLabel={gt`Filter threads by environment`}
        active={selectedEnvironment !== undefined}
        actions={[
          {
            id: "all",
            title: gt`All environments`,
            state: props.selectedEnvironmentId === null ? "on" : "off",
          },
          ...props.environments.map((environment) => ({
            id: JSON.stringify(environment.environmentId),
            title: environment.label,
            image: environment.icon,
            state:
              environment.environmentId === props.selectedEnvironmentId
                ? ("on" as const)
                : ("off" as const),
          })),
        ]}
        onSelect={(id) => {
          if (id === "all") props.onEnvironmentChange(null);
          else {
            const environment = props.environments.find(
              (candidate) => JSON.stringify(candidate.environmentId) === id,
            );
            if (environment) props.onEnvironmentChange(environment.environmentId);
          }
        }}
      />
      <ListFilterMenu
        label={projectLabel}
        selectionIcon={excludedProjects.length > 0 ? "eye.slash" : undefined}
        accessibilityLabel={gt`Filter threads by project`}
        active={selectedProject !== undefined || excludedProjects.length > 0}
        actions={[
          {
            id: "all",
            title: gt`All projects`,
            state:
              props.selectedProjectKey === null && excludedProjects.length === 0 ? "on" : "off",
          },
          ...props.projects.map((project) => ({
            id: JSON.stringify(project.key),
            title: project.label,
            state: project.key === props.selectedProjectKey ? ("on" as const) : ("off" as const),
          })),
          ...(props.projects.length > 0 && props.onToggleExcludedProject
            ? [
                {
                  id: "exclude-projects",
                  title: gt`Exclude projects`,
                  image: "eye.slash",
                  subactions: props.projects.map((project) => {
                    const excluded = excludedProjectKeySet.has(project.key);
                    return {
                      id: `exclude:${JSON.stringify(project.key)}`,
                      title: project.label,
                      ...(excluded ? { image: "eye.slash" } : {}),
                      state: excluded ? ("on" as const) : ("off" as const),
                    };
                  }),
                },
              ]
            : []),
        ]}
        onSelect={(id) => {
          if (id === "all") props.onProjectChange(null);
          else if (id.startsWith("exclude:")) {
            const targetId = id.slice("exclude:".length);
            const project = props.projects.find(
              (candidate) => JSON.stringify(candidate.key) === targetId,
            );
            if (project) props.onToggleExcludedProject?.(project.key);
          } else {
            const project = props.projects.find(
              (candidate) => JSON.stringify(candidate.key) === id,
            );
            if (project) props.onProjectChange(project.key);
          }
        }}
      />
      {props.selectedEnvironmentId !== null ||
      props.selectedProjectKey !== null ||
      excludedProjects.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={gt`Reset thread filters`}
          className="h-8 w-8 items-center justify-center"
          onPress={() => {
            props.onEnvironmentChange(null);
            props.onProjectChange(null);
          }}
        >
          <SymbolView name="xmark.circle.fill" size={18} tintColorClassName="accent-icon-muted" />
        </Pressable>
      ) : null}
      {props.onToggleSelectionMode ? (
        <Chip
          label={gt({ context: "verb, enters multi-select mode for threads" })`Select`}
          accessibilityLabel={props.selectionActive ? gt`Cancel selection` : gt`Select threads`}
          icon="checkmark.circle"
          selected={props.selectionActive}
          glass
          colorScheme={themeAppearance}
          onPress={props.onToggleSelectionMode}
        />
      ) : null}
    </ScrollView>
  );
}
