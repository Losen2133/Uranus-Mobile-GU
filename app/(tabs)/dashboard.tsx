import useAppToast from '@/components/AppToast';
import AnalyticsBoard from '@/components/AnalyticsBoard';
import SelectOrgDisplay from '@/components/SelectOrgDisplay';
import SkeletonLoading from '@/components/SkeletonLoading';
import { Accordion, AccordionContent, AccordionHeader, AccordionIcon, AccordionItem, AccordionTitleText, AccordionTrigger } from '@/components/ui/accordion';
import { Box } from '@/components/ui/box';
import { Divider } from '@/components/ui/divider';
import { Heading } from '@/components/ui/heading';
import { ChevronDownIcon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { useFam } from '@/hooks/useFamOpacity';
import { useOrganization } from '@/hooks/useOrganization';
import { OrganizationDashboardData, SelectedOrgDashboardData, SelectedOrgLivestocksLogsSummaryData, SelectedOrgLivestocksSummaryData, SelectedOrgMembersSummaryData, SelectedOrgSensorsSummaryData, } from '@/interfaces/interfaces';
import { fetchOrgDashboard, fetchSelectedOrgSummary } from '@/utils/apiFetch';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Dimensions } from 'react-native';
import {
  GestureHandlerRootView,
  RefreshControl,
  ScrollView
} from 'react-native-gesture-handler';
import { Carousel } from 'react-native-reanimated-carousel';

type DashboardMetric = {
  label: string;
  value: number | string;
  accentColor?: string;
};

function DashboardSectionHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Box className="mb-4 rounded-2xl border border-border bg-card p-4">
      <Heading className="text-xl font-bold text-foreground">
        {title}
      </Heading>
      <Text className="mt-1 text-sm text-muted-foreground">
        {description}
      </Text>
    </Box>
  );
}

function MetricGrid({ metrics }: { metrics: DashboardMetric[] }) {
  return (
    <VStack space="sm">
      {Array.from({ length: Math.ceil(metrics.length / 2) }, (_, rowIndex) => {
        const rowMetrics = metrics.slice(rowIndex * 2, rowIndex * 2 + 2);

        return (
          <Box key={rowIndex} className="flex-row gap-3">
            {rowMetrics.map((metric) => (
              <Box
                key={metric.label}
                className="min-h-24 flex-1 rounded-2xl border border-border bg-card p-4"
              >
                <Box
                  className="mb-3 h-1.5 w-8 rounded-full"
                  style={{ backgroundColor: metric.accentColor ?? "#64748b" }}
                />
                <Text className="text-xs leading-4 text-muted-foreground">
                  {metric.label}
                </Text>
                <Text
                  className="mt-1 text-2xl font-bold text-foreground"
                  style={metric.accentColor ? { color: metric.accentColor } : undefined}
                >
                  {metric.value}
                </Text>
              </Box>
            ))}
            {rowMetrics.length === 1 && <Box className="flex-1" />}
          </Box>
        );
      })}
    </VStack>
  );
}

function OrganizationsTab({
  orgBriefData,
  refreshing,
  onRefresh,
}: {
  orgBriefData: OrganizationDashboardData[] | undefined;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  if (orgBriefData === undefined) {
    return (
      <SkeletonLoading
        skeletonVariant="index2"
        itemHeight={50}
      />
    );
  }

  return (
    <ScrollView
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
        />
      }
      stickyHeaderIndices={[0]}
    >
      <DashboardSectionHeader
        title="Organizations"
        description="A quick look at your teams and resources."
      />
      <Accordion
        type="single"
        isCollapsible={true}
        isDisabled={false}
      >
        {orgBriefData.map((org) => (
          <AccordionItem
            key={org.id}
            value={`org-${org.id}`}
            className="mb-3 rounded-2xl border border-border bg-card px-4"
          >
            <AccordionHeader>
              <AccordionTrigger>
                {({ isExpanded }: { isExpanded: boolean }) => (
                  <>
                    <AccordionTitleText className='font-bold'>
                      {org.organization_name}
                    </AccordionTitleText>

                    <AccordionIcon as={ChevronDownIcon} />
                  </>
                )}
              </AccordionTrigger>
            </AccordionHeader>

            <AccordionContent className="border-t border-border py-3">
              <VStack space="sm">
                <Box className="flex-row justify-between">
                  <Text className="text-muted-foreground">Owner</Text>
                  <Text className="font-semibold">{org.owner.name}</Text>
                </Box>

                <Box className="flex-row justify-between">
                  <Text className="text-muted-foreground">Members</Text>
                  <Text className="font-semibold">{org.members_count}</Text>
                </Box>

                <Box className="flex-row justify-between">
                  <Text className="text-muted-foreground">Livestock</Text>
                  <Text className="font-semibold">
                    <Text className="text-green-500">{org.livestocks.plant}</Text>
                    <Text className="text-foreground"> plants · </Text>
                    <Text className="text-blue-500">{org.livestocks.fish}</Text>
                    <Text className="text-foreground"> fish · {org.livestocks.total} total</Text>
                  </Text>
                </Box>

                <Box className="flex-row justify-between">
                  <Text className="text-muted-foreground">Sensors</Text>
                  <Text className="font-semibold">{org.sensors_count}</Text>
                </Box>
              </VStack>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </ScrollView>
  );
}

function MembersTab({
  membersBriefData,
  refreshing,
  onRefresh,
}: {
  membersBriefData: SelectedOrgMembersSummaryData | undefined;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  if (membersBriefData === undefined) {
    return (
      <SkeletonLoading
        skeletonVariant="index2"
        itemHeight={50}
      />
    );
  }

  return (
    <VStack space="md">
      <DashboardSectionHeader
        title="Members"
        description="People and roles in your organization."
      />
      <MetricGrid
        metrics={[
          { label: "Total members", value: membersBriefData.total },
          { label: "Active", value: membersBriefData.active, accentColor: "#22c55e" },
          { label: "Inactive", value: membersBriefData.inactive, accentColor: "#f87171" },
          { label: "Admins", value: membersBriefData.roles.admin, accentColor: "#60a5fa" },
          { label: "Observers", value: membersBriefData.roles.observer, accentColor: "#a78bfa" },
          { label: "Maintenance", value: membersBriefData.roles.maintenance, accentColor: "#fbbf24" },
        ]}
      />
    </VStack>
  );
}

function LivestockTab({
    livestockBriefData,
    livestockLogsBriefData,
    refreshing,
    onRefresh,
}: {
    livestockBriefData: SelectedOrgLivestocksSummaryData | undefined;
    livestockLogsBriefData: SelectedOrgLivestocksLogsSummaryData | undefined;
    refreshing: boolean;
    onRefresh: () => void;
}) {
    if (
      livestockBriefData === undefined ||
      livestockLogsBriefData === undefined
    ) {
      return (
        <SkeletonLoading
            skeletonVariant="index2"
            itemHeight={50}
        />
      );
    }

    return (
      <ScrollView stickyHeaderIndices={[0]}>
        <DashboardSectionHeader
          title="Livestock"
          description="Plants, fish, harvests, and recent activity."
        />
        <MetricGrid
          metrics={[
            { label: "Total livestock", value: livestockBriefData.total },
            { label: "Plants", value: livestockBriefData.plant, accentColor: "#22c55e" },
            { label: "Fish", value: livestockBriefData.fish, accentColor: "#3b82f6" },
            { label: "Harvested", value: livestockBriefData.harvested, accentColor: "#fbbf24" },
          ]}
        />
        <Divider className="my-2" />
        <Box className="mb-1">
          <Heading className="text-lg font-bold text-foreground">Livestock activity</Heading>
          <Text className="mt-1 text-sm text-muted-foreground">Logs and concerns across your livestock.</Text>
        </Box>
        <MetricGrid
          metrics={[
            { label: "Livestock with logs", value: livestockLogsBriefData.total },
            { label: "Total logs", value: livestockLogsBriefData.logs },
            { label: "All concerns", value: livestockLogsBriefData.concerns.total },
            { label: "Open concerns", value: livestockLogsBriefData.concerns.open, accentColor: "#f87171" },
            { label: "Closed concerns", value: livestockLogsBriefData.concerns.closed, accentColor: "#22c55e" },
            { label: "Low severity", value: livestockLogsBriefData.concerns.severity.low, accentColor: "#22c55e" },
            { label: "Moderate severity", value: livestockLogsBriefData.concerns.severity.moderate, accentColor: "#fbbf24" },
            { label: "High severity", value: livestockLogsBriefData.concerns.severity.high, accentColor: "#fb923c" },
            { label: "Critical severity", value: livestockLogsBriefData.concerns.severity.critical, accentColor: "#ef4444" },
          ]}
        />
      </ScrollView>
    );
}


function SensorsTab({
  sensorsBriefData,
  refreshing,
  onRefresh,
}: {
  sensorsBriefData: SelectedOrgSensorsSummaryData | undefined;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  if (sensorsBriefData === undefined) {
    return (
      <SkeletonLoading
        skeletonVariant="index2"
        itemHeight={50}
      />
    );
  }

  return (
    <ScrollView
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
        />
      }
    >
      <VStack space="md">
        <DashboardSectionHeader
          title="Sensors"
          description="Device status and monitoring coverage."
        />
        <MetricGrid
          metrics={[
            { label: "Total sensors", value: sensorsBriefData.total },
            { label: "Online", value: sensorsBriefData.online, accentColor: "#22c55e" },
            { label: "Offline", value: sensorsBriefData.offline, accentColor: "#f87171" },
          ]}
        />
        <Divider className="my-2" />
        <Box className="mb-1">
          <Heading className="text-lg font-bold text-foreground">Sensors by purpose</Heading>
          <Text className="mt-1 text-sm text-muted-foreground">What your devices are measuring.</Text>
        </Box>
        <MetricGrid
          metrics={[
            { label: "Temperature", value: sensorsBriefData.temperature, accentColor: "#fb923c" },
            { label: "pH", value: sensorsBriefData.ph, accentColor: "#3b82f6" },
            { label: "Water level", value: sensorsBriefData.water_level, accentColor: "#06b6d4" },
          ]}
        />
      </VStack>
    </ScrollView>
  );
}


export default function DashboardScreen() {
  const { selectedOrganizationId } = useOrganization();
  const { width, height } = Dimensions.get('window');

  const [currentIndex, setCurrentIndex] = useState(0);

  const { famOpacity, setFamOpacity } = useFam();

  const [orgBriefData, setOrgBriefData] = useState<OrganizationDashboardData[] | undefined>(undefined);
  const [selectedOrgSummaryData, setSelectedOrgSummaryData] = useState<SelectedOrgDashboardData | undefined>(undefined);

  const [refreshing, setRefreshing] = useState(false);

  const { showToast } = useAppToast();

  const handleFetchOrgDashboard = async () => {
    try {
        await fetchOrgDashboard(setOrgBriefData);
    } catch (error) {
        showToast({
            action: 'error',
            title: 'Failed to Fetch Organization Dashboard',
            description: 'Failed to fetch organization dashboard, please try again later.',
        });
    }
  };

  const handleFetchSummaryData = async () => {
    try {
        await fetchSelectedOrgSummary(selectedOrganizationId, setSelectedOrgSummaryData);
    } catch (error) {
        showToast({
            action: 'error',
            title: 'Failed to Fetch Members',
            description:
                'Failed to fetch organization members, please try again later.',
        });
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);

    try {
      await handleFetchOrgDashboard();
    } finally {
      setRefreshing(false);
    }
  };

  const data = [
    { id: 1, title: 'Organizations' },
    { id: 2, title: 'Members' },
    { id: 3, title: 'Livestocks' },
    { id: 4, title: 'Sensors' },
    { id: 5, title: 'Analytics' },
  ];

  useFocusEffect(
    useCallback(() => {
      handleFetchOrgDashboard();
      if(selectedOrganizationId) {
        handleFetchSummaryData();
      }
    }, [selectedOrganizationId])
  );

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Box className="mx-5 mt-3 flex-row items-center justify-between">
        <Text className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Swipe to explore
        </Text>
        <Text className="text-xs font-semibold text-muted-foreground">
          {String(currentIndex + 1).padStart(2, "0")} / {String(data.length).padStart(2, "0")}
        </Text>
      </Box>

      <Box className="mx-5 mt-2 flex-row items-center justify-end gap-2">
        {data.map((_, index) => (
          <Box
            key={index}
            className={
              index === currentIndex
                ? 'h-2 w-6 rounded-full bg-primary'
                : 'h-2 w-2 rounded-full bg-border'
            }
          />
        ))}
      </Box>

      <Carousel
        style={{
          width,
          height: height * 0.8,
          // borderWidth: 1,
          // borderColor: 'white'
        }}
        data={data}
        onConfigurePanGesture={(gesture) => {
          gesture.activeOffsetX([-20, 20]);
        }}
        onScrollStart={() => {
          if (famOpacity === 100) {
            setFamOpacity(35);
          }
        }}
        onProgressChange={(absoluteProgress) => {
          setCurrentIndex(Math.round(absoluteProgress));
        }}
        renderItem={({ item }) => (
          <VStack space="md" className="flex-1 m-5">
            {!selectedOrganizationId && item.id !== 1 ? (
              <SelectOrgDisplay />
            ) : (
              <Box className="flex-1 rounded-xl">
                {item.id === 1 && (
                  <OrganizationsTab
                    orgBriefData={orgBriefData}
                    refreshing={refreshing}
                    onRefresh={handleRefresh}
                  />
                )}
                {item.id === 2 && (
                  <MembersTab
                    membersBriefData={selectedOrgSummaryData?.members}
                    refreshing={refreshing}
                    onRefresh={handleRefresh}
                  />
                )}
                {item.id === 3 && (
                  <LivestockTab
                    livestockBriefData={selectedOrgSummaryData?.livestocks}
                    livestockLogsBriefData={selectedOrgSummaryData?.logs}
                    refreshing={refreshing}
                    onRefresh={handleRefresh}
                  />
                )}
                {item.id === 4 && (
                  <SensorsTab
                    sensorsBriefData={selectedOrgSummaryData?.sensors}
                    refreshing={refreshing}
                    onRefresh={handleRefresh}
                  />
                )}
                {item.id === 5 && selectedOrganizationId && (
                  <AnalyticsBoard organizationId={selectedOrganizationId} />
                )}
              </Box>
            )}
          </VStack>
        )}
      />
    </GestureHandlerRootView>
  );
}
