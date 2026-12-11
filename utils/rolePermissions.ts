export type OrganizationRole =
    | "owner"
    | "admin"
    | "maintenance"
    | "observer"
    | string
    | null;

export function canManageMembers(role: OrganizationRole): boolean {
    return role === "owner" || role === "admin" || role === "observer";
}

export function canManageResources(role: OrganizationRole): boolean {
    return role === "owner" || role === "admin" || role === "maintenance";
}

export function canRecordLivestockLogs(role: OrganizationRole): boolean {
    return (
        role === "owner" ||
        role === "admin" ||
        role === "maintenance" ||
        role === "observer"
    );
}

export function isOrganizationManager(role: OrganizationRole): boolean {
    return role === "owner" || role === "admin";
}
