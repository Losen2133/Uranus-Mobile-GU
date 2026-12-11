import useAppToast from "@/components/AppToast";
import EmptyState from "@/components/EmptyState";
import SelectOrgDisplay from "@/components/SelectOrgDisplay";
import SkeletonLoading from "@/components/SkeletonLoading";
import { Box } from "@/components/ui/box";
import { Button, ButtonIcon } from "@/components/ui/button";
import { Center } from "@/components/ui/center";
import { Divider } from "@/components/ui/divider";
import { HStack } from "@/components/ui/hstack";
import { Icon } from "@/components/ui/icon";
import { Image } from "@/components/ui/image";
import { Input, InputField, InputIcon, InputSlot } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { useFam } from "@/hooks/useFamOpacity";
import { useOrganization } from "@/hooks/useOrganization";
import { LivestockData } from "@/interfaces/interfaces";
import { fetchLivestockData } from "@/utils/apiFetch";
import { formatDate, getDaysLeft } from "@/utils/stringUtils";
import { canManageResources } from "@/utils/rolePermissions";
import { Picker } from "@react-native-picker/picker";
import { useFocusEffect, useNavigation, useRouter } from "expo-router";
import { Check, Folder, Plus, SearchIcon } from "lucide-react-native";
import { useCallback, useLayoutEffect, useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, RefreshControl, SectionList, StyleSheet } from "react-native";

function isLivestockReady(livestock: LivestockData): boolean {
    if (livestock.harvested) {
        return true;
    }

    if (livestock.type === "plant") {
        const startDate = livestock.data.phase === "nursery"
            ? livestock.created_at
            : livestock.data.phase_changed_on;
        const duration = livestock.data.phase === "nursery"
            ? livestock.data.nursery_days
            : livestock.data.harvest_days;

        return Boolean(startDate) && getDaysLeft(startDate, duration) === 0;
    }

    return getDaysLeft(livestock.created_at, livestock.data.growth_days) === 0;
}

export default function LivestockScreen() {
    const { selectedOrganizationId, selectedOrganizationUserRole } = useOrganization();
    const canManageLivestock = canManageResources(selectedOrganizationUserRole);
    const navigation = useNavigation();
    const [loading, setLoading] = useState(true);
    const [livestockData, setLivestockData] = useState<LivestockData[]>([]);
    const [query, setQuery] = useState<string>('');
    const [refreshing, setRefreshing] = useState(false);
    const [selectedFilter, setSelectedFilter] = useState<
        "active:all" | "active:plant" | "active:fish" | "harvested:all" | "harvested:plant" | "harvested:fish"
    >("active:all");
    const router = useRouter();
    const { famOpacity, setFamOpacity } = useFam();
    const { showToast } = useAppToast();

    useLayoutEffect(() => {
        navigation.setOptions({
            headerRight: () =>
                selectedOrganizationId ? (
                    <>
                        {canManageLivestock && (
                            <>
                                <Button
                                    className="h-8 w-8 rounded-full p-0 mr-2"
                                    onPress={() => router.push('/livestock/profiles')}
                                >
                                    <ButtonIcon as={Folder} className="h-5 w-5" />
                                </Button>
                                <Button
                                    className="h-8 w-8 rounded-full p-0"
                                    onPress={() => router.push('/livestock/form')}
                                >
                                    <ButtonIcon as={Plus} className="h-5 w-5" />
                                </Button>
                            </>
                        )}
                    </>
                    
                ) : null,
        });
    });

    const handleFetchLivestock = async () => {
        if (!selectedOrganizationId) {
            return;
        }

        // setLoading(true);

        try {
            await fetchLivestockData(
                selectedOrganizationId,
                setLivestockData
            );
        } catch (error) {
            // const message =
            //     error instanceof Error
            //         ? error.message
            //         : 'An unexpected error occurred';

            showToast({
                action: "error",
                title: "Failed to Fetch Livestock",
                description: "Failed to fetch available livestocks, please try again later.",
            });
        } finally {
            // setLoading(false);
        }
    };



    useFocusEffect(
        useCallback(() => {
            const fetchData = async () => {
                try {
                    await handleFetchLivestock();
                } finally {
                    setLoading(false);
                }
            }
            if (selectedOrganizationId) {
                fetchData();
            }
        }, [selectedOrganizationId])
    );

    const handleRefresh = () => {
        setRefreshing(true);
        selectedOrganizationId && handleFetchLivestock();
        setRefreshing(false);
    }

    const filteredLivestock = useMemo(() => {
        const searchQuery = query.trim().toLowerCase();

        return livestockData.filter((livestock) => {
            const matchesHarvestStatus = selectedFilter.startsWith("active:")
                ? !livestock.harvested
                : livestock.harvested;
            const selectedType = selectedFilter.split(":")[1];
            const matchesType = selectedType === "all" || livestock.type === selectedType;

            if (!matchesHarvestStatus || !matchesType) {
                return false;
            }

            if (!searchQuery) {
                return true;
            }

            return (
                livestock.livestock_name.toLowerCase().includes(searchQuery) ||
                livestock.species_name.toLowerCase().includes(searchQuery) ||
                livestock.type.toLowerCase().includes(searchQuery) ||
                livestock.description.toLowerCase().includes(searchQuery)
            );
        });
    }, [livestockData, query, selectedFilter]);

    const sections = useMemo(() => {
        const grouped = filteredLivestock.reduce((acc, livestock) => {
            const type = livestock.type;

            if (!acc[type]) {
                acc[type] = [];
            }

            acc[type].push(livestock);

            return acc;
        }, {} as Record<string, LivestockData[]>);

        const order = ["plant", "fish"];

        return Object.entries(grouped)
            .sort(([typeA], [typeB]) => {
                return order.indexOf(typeA) - order.indexOf(typeB);
            })
            .map(([title, data]) => ({
                title: title.charAt(0).toUpperCase() + title.slice(1),
                data,
            }));
    }, [filteredLivestock]);

    const isLivestocksEmpty = livestockData.length === 0;
    const isFilteredEmpty = filteredLivestock.length === 0;

    return (
        <>
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
                {!selectedOrganizationId ? (
                    <SelectOrgDisplay />
                ) : (
                    <VStack className="flex-1 p-5 mb-12"
                        space='md'
                    >
                        <Box>
                            <Input
                                isDisabled={isLivestocksEmpty}
                            >
                                <InputSlot>
                                    <InputIcon as={SearchIcon} />
                                </InputSlot>
                                <InputField
                                    type="text"
                                    placeholder="Search..."
                                    placeholderTextColor={'gray'}
                                    value={query}
                                    onChangeText={(text) => setQuery(text)}
                                />
                            </Input>
                        </Box>
                        <Box className="border border-outline-300 border-white h-8 rounded-md justify-center px-3">
                            <Picker
                                selectedValue={selectedFilter}
                                onValueChange={(value) => {
                                    setSelectedFilter(value);
                                }}
                                dropdownIconColor="white"
                                style={{
                                    color: "white",
                                    marginHorizontal: -10,
                                }}
                                enabled={!isLivestocksEmpty}
                            >
                                <Picker.Item
                                    label="Active: Plants"
                                    value="active:plant"
                                />
                                <Picker.Item
                                    label="Active: Fish"
                                    value="active:fish"
                                />
                                <Picker.Item
                                    label="Active: All"
                                    value="active:all"
                                />
                                <Picker.Item
                                    label="Harvested: Plants"
                                    value="harvested:plant"
                                />
                                <Picker.Item
                                    label="Harvested: Fish"
                                    value="harvested:fish"
                                />
                                <Picker.Item
                                    label="Harvested: All"
                                    value="harvested:all"
                                />
                            </Picker>
                        </Box>
                        {loading ? (
                            <SkeletonLoading />
                        ) : isLivestocksEmpty && !loading ? (
                            <EmptyState
                                message="There are no livestocks available."
                                onRefresh={handleRefresh}
                            />
                        ) : isFilteredEmpty ? (
                            <Center className="flex-1">
                                <Text>No livestocks match your search or filter.</Text>
                            </Center>
                        ) : (
                            <SectionList
                                sections={sections}
                                keyExtractor={(item) => item.id.toString()}
                                onScrollBeginDrag={() => {
                                    if (famOpacity === 100)
                                        setFamOpacity(35);
                                }}
                                renderSectionHeader={({ section }) => (
                                    <Box className="px-4 py-2 bg-background">
                                        <Text className="text-xs font-semibold uppercase text-foreground">
                                            {section.title}
                                        </Text>

                                        <Divider className="mt-2" />
                                    </Box>
                                )}
                                renderItem={({ item }) => (
                                    <Pressable
                                        key={item.id}
                                        style={({ pressed }) => [
                                            styles.item,

                                            isLivestockReady(item) &&
                                                item.type === "plant" && {
                                                    borderColor: "#22c55e",
                                                    backgroundColor: "#22c55e25",
                                                },

                                            isLivestockReady(item) &&
                                                item.type === "fish" && {
                                                    borderColor: "#3b82f6",
                                                    backgroundColor: "#3b82f625",
                                                },

                                            pressed && styles.pressed,
                                        ]}
                                        onPress={() => {
                                            // setSelectedLivestock(item); setIsViewingSelectedLivestock(true);
                                            router.push({
                                                pathname: '/livestock/[livestockId]',
                                                params: {
                                                    livestockId: item.id,
                                                    livestockName: item.livestock_name
                                                }
                                            })
                                        }}
                                    >
                                        {item.open_concerns_count > 0 && (
                                            <Box
                                                className="absolute top-2 left-2 w-6 h-6 rounded-full bg-red-500 items-center justify-center z-10"
                                            >
                                                <Text className="text-white text-xs font-bold">
                                                    {item.open_concerns_count}
                                                </Text>
                                            </Box>
                                        )}
                                        <HStack space="md">
                                            <Center>
                                                <Image
                                                    size="sm"
                                                    className="border-1 border-white rounded-full"
                                                    source={{
                                                        uri: `${item.image_url}`
                                                    }}
                                                    alt="Plant Image Here"
                                                />
                                            </Center>
                                            <Box className="flex-1">
                                                <Box className="justify-between flex-row items-center">
                                                    <Text className="font-bold text-lg">
                                                        {item.livestock_name} {item.harvested && <Icon as={Check} />}
                                                    </Text>
                                                    
                                                    <Text className="text-sm text-foreground/70">
                                                        { formatDate(item.created_at, "numeric") }
                                                    </Text>
                                                </Box> 
                                                <Text className="text-md text-foreground/70">Species: {item.species_name}</Text>
                                                <Text className="mt-1">
                                                    {item.description}
                                                </Text>
                                                {!item.harvested && isLivestockReady(item) && (
                                                    <Text
                                                        className="mt-1 font-semibold"
                                                        style={{
                                                            color: item.type === "plant" ? "#22c55e" : "#3b82f6",
                                                        }}
                                                    >
                                                        {item.type === "plant" && item.data.phase === "nursery"
                                                            ? "Ready for Transfer!"
                                                            : "Ready for Harvest!"}
                                                    </Text>
                                                )}
                                            </Box>
                                        </HStack>
                                        
                                    </Pressable>
                                )}
                                refreshControl={
                                    <RefreshControl
                                        refreshing={refreshing}
                                        onRefresh={handleRefresh}
                                    />
                                }
                            />
                        )}
                    </VStack>
                )}
            </KeyboardAvoidingView>
        </>
    )
}

const styles = StyleSheet.create({
    item: {
        borderWidth: 2,
        borderColor: 'black',
        backgroundColor: '#ffffff25',
        borderRadius: 10,
        padding: 10,
        marginBottom: 10
    },
    pressed: {
        backgroundColor: 'black',
        borderColor: 'white'
    },
})