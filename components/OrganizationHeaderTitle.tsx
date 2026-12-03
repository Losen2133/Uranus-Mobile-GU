import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { useOrganization } from "@/hooks/useOrganization";

type OrganizationHeaderTitleProps = {
    title: string;
};

export default function OrganizationHeaderTitle({ title }: OrganizationHeaderTitleProps) {
    const { selectedOrganizationName } = useOrganization();

    return (
        <VStack style={{ maxWidth: 220 }} className="ml-2">
            <Text className="text-lg font-bold text-white" numberOfLines={1}>
                {title.trim()}
            </Text>
            <Text className="text-xs text-white/70" numberOfLines={1}>
                Organization: {selectedOrganizationName ?? "None selected"}
            </Text>
        </VStack>
    );
}
