import SelectOrgDisplay from "@/components/SelectOrgDisplay";
import SkeletonLoading from "@/components/SkeletonLoading";
import { Box } from "@/components/ui/box";
import { Button, ButtonText } from "@/components/ui/button";
import { Center } from "@/components/ui/center";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { useFam } from "@/hooks/useFamOpacity";
import { useOrganization } from "@/hooks/useOrganization";
import {
    OrganizationActivityCategory,
    OrganizationActivityLog,
    PaginatedOrganizationActivityLogs,
} from "@/interfaces/interfaces";
import { getOrganizationActivityLogs } from "@/utils/apiFetch";
import { formatDateTime } from "@/utils/stringUtils";
import { Picker } from "@react-native-picker/picker";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    RefreshControl,
} from "react-native";

type ActivityFilter = OrganizationActivityCategory | "";

const activityCategories: { value: ActivityFilter; label: string }[] = [
    { value: "", label: "All activity" },
    { value: "organization", label: "Organization" },
    { value: "member", label: "Members" },
    { value: "sensor", label: "Sensors" },
    // { value: "camera", label: "Cameras" },
    { value: "reminder", label: "Reminders" },
    { value: "livestock", label: "Livestock" },
];

function ActivityCard({ activity }: { activity: OrganizationActivityLog }) {
    return (
        <Box className="mb-3 rounded-xl border border-border bg-card p-4">
            <Text className="text-xs text-muted-foreground">
                {formatDateTime(activity.created_at) || "Unknown date"}
            </Text>
            <Box className="mt-2 flex-row items-center justify-between gap-3">
                <Text className="flex-1 font-semibold text-foreground">
                    {activity.actor_name ?? "System"}
                </Text>
                <Text className="text-xs capitalize text-muted-foreground">
                    {activity.category}
                </Text>
            </Box>
            <Text className="mt-2 leading-5 text-foreground">
                {activity.description}
            </Text>
        </Box>
    );
}

export default function ActivitiesScreen() {
    const { selectedOrganizationId } = useOrganization();
    const { famOpacity, setFamOpacity } = useFam();
    const [category, setCategory] = useState<ActivityFilter>("");
    const [activities, setActivities] = useState<OrganizationActivityLog[]>([]);
    const [result, setResult] = useState<PaginatedOrganizationActivityLogs | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [loadFailed, setLoadFailed] = useState(false);
    const [loadMoreFailed, setLoadMoreFailed] = useState(false);
    const requestVersion = useRef(0);
    const loadingMoreRef = useRef(false);

    const fetchFirstPage = useCallback(async (isRefresh = false) => {
        const currentRequest = ++requestVersion.current;
        loadingMoreRef.current = false;
        setLoadingMore(false);
        setLoadMoreFailed(false);
        setLoadFailed(false);

        if (!selectedOrganizationId) {
            setActivities([]);
            setResult(null);
            setLoading(false);
            setRefreshing(false);
            return;
        }

        if (isRefresh) {
            setRefreshing(true);
        } else {
            setActivities([]);
            setResult(null);
            setLoading(true);
            setRefreshing(false);
        }

        try {
            const page = await getOrganizationActivityLogs(
                selectedOrganizationId,
                1,
                category || undefined
            );

            if (requestVersion.current !== currentRequest) {
                return;
            }

            setActivities(page.data);
            setResult(page);
        } catch {
            if (requestVersion.current === currentRequest) {
                setLoadFailed(true);
            }
        } finally {
            if (requestVersion.current === currentRequest) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, [category, selectedOrganizationId]);

    useFocusEffect(
        useCallback(() => {
            void fetchFirstPage();

            return () => {
                requestVersion.current += 1;
            };
        }, [fetchFirstPage])
    );

    const fetchNextPage = useCallback(async () => {
        if (
            !selectedOrganizationId ||
            !result ||
            loading ||
            loadingMoreRef.current ||
            result.current_page >= result.last_page
        ) {
            return;
        }

        const currentRequest = requestVersion.current;
        const nextPage = result.current_page + 1;
        loadingMoreRef.current = true;
        setLoadingMore(true);
        setLoadMoreFailed(false);

        try {
            const page = await getOrganizationActivityLogs(
                selectedOrganizationId,
                nextPage,
                category || undefined
            );

            if (requestVersion.current !== currentRequest) {
                return;
            }

            setActivities((currentActivities) => [
                ...currentActivities,
                ...page.data,
            ]);
            setResult(page);
        } catch {
            if (requestVersion.current === currentRequest) {
                setLoadMoreFailed(true);
            }
        } finally {
            if (requestVersion.current === currentRequest) {
                loadingMoreRef.current = false;
                setLoadingMore(false);
            }
        }
    }, [category, loading, result, selectedOrganizationId]);

    const retryInitialLoad = () => {
        void fetchFirstPage(activities.length > 0);
    };

    if (!selectedOrganizationId) {
        return <SelectOrgDisplay />;
    }

    return (
        <VStack className="flex-1 px-4 pt-3" space="md">
            <Heading className="text-lg font-bold text-foreground">
                Action Log
            </Heading>

            <Box className="h-12 justify-center rounded-md border border-outline-300 px-2">
                <Picker
                    selectedValue={category}
                    onValueChange={(value: ActivityFilter) => setCategory(value)}
                    dropdownIconColor="white"
                    style={{ color: "white", marginHorizontal: -8 }}
                >
                    {activityCategories.map((option) => (
                        <Picker.Item
                            key={option.value || "all"}
                            label={option.label}
                            value={option.value}
                        />
                    ))}
                </Picker>
            </Box>

            {loading && activities.length === 0 ? (
                <SkeletonLoading skeletonVariant="index2" itemHeight={80} />
            ) : loadFailed && activities.length === 0 ? (
                <Center className="flex-1 gap-3">
                    <Text className="text-center text-foreground">
                        The action log could not be loaded.
                    </Text>
                    <Button onPress={retryInitialLoad} variant="outline">
                        <ButtonText>Try again</ButtonText>
                    </Button>
                </Center>
            ) : (
                <FlatList
                    key={`${selectedOrganizationId}-${category}`}
                    className="flex-1"
                    contentContainerStyle={{ flexGrow: 1, paddingBottom: 96 }}
                    data={activities}
                    keyExtractor={(activity) => String(activity.id)}
                    renderItem={({ item }) => <ActivityCard activity={item} />}
                    onEndReached={() => void fetchNextPage()}
                    onEndReachedThreshold={0.4}
                    onScrollBeginDrag={() => {
                        if (famOpacity === 100) {
                            setFamOpacity(35);
                        }
                    }}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={() => void fetchFirstPage(true)}
                        />
                    }
                    ListHeaderComponent={
                        loadFailed ? (
                            <Box className="mb-3 rounded-xl border border-error-500 p-4">
                                <Text className="mb-2 text-foreground">
                                    Could not refresh the action log.
                                </Text>
                                <Button onPress={retryInitialLoad} variant="outline">
                                    <ButtonText>Try again</ButtonText>
                                </Button>
                            </Box>
                        ) : null
                    }
                    ListEmptyComponent={
                        <Center className="flex-1 px-4">
                            <Text className="text-center text-muted-foreground">
                                No activity recorded yet. New actions in this organization will appear here.
                            </Text>
                        </Center>
                    }
                    ListFooterComponent={
                        result ? (
                            <VStack className="items-center gap-3 py-4">
                                <Text className="text-center text-xs text-muted-foreground">
                                    Page {result.current_page} of {result.last_page} · {result.total}{" "}
                                    {result.total === 1 ? "entry" : "entries"}
                                </Text>
                                {loadingMore && <ActivityIndicator />}
                                {loadMoreFailed && (
                                    <Button onPress={() => void fetchNextPage()} variant="outline">
                                        <ButtonText>Could not load more. Try again</ButtonText>
                                    </Button>
                                )}
                            </VStack>
                        ) : null
                    }
                />
            )}
        </VStack>
    );
}
