import { LivestockData, LivestockLogData, LivestockProfileData, OrganizationActivityCategory, OrganizationDashboardData, OrganizationData, OrganizationMember, PaginatedOrganizationActivityLogs, Role, SelectedOrgDashboardData, SensorData, SensorDeviceCommandData, SensorDeviceCommandName, SensorMaintenanceReminderData, UserData, UserOrgRoleResponse, UserSettings } from "@/interfaces/interfaces";
import type { PaginatedMobileNotifications } from "@/interfaces/interfaces";
import { File } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import * as SecureStore from "expo-secure-store";
import { Dispatch, SetStateAction } from "react";
import { TempUnit } from "./stringUtils";
export const URANUS_URL = "https://uranus.luscsusjr.dpdns.org";

export async function loginUser(email: string, password: string) {
    const response = await fetch(`${URANUS_URL}/api/login`, {
        method: "POST",
        headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
    });

    return {
        response,
        data: await response.json(),
    };
}

export async function changePassword({
    currentPassword,
    newPassword,
    confirmPassword,
}: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
}) {
    const token = await SecureStore.getItemAsync("userToken");

    if (!token) {
        throw new Error(
            "No authorization token found. Please log in."
        );
    }

    const response = await fetch(
        `${URANUS_URL}/api/change-password`,
        {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                current_password: currentPassword,
                password: newPassword,
                password_confirmation: confirmPassword,
            }),
        }
    );

    const responseData = await response.json();

    if (response.status === 401) {
        throw new Error(
            "Session expired. Please log in again."
        );
    }

    if (!response.ok) {
        throw new Error(
            responseData.message ?? "Failed to change password."
        );
    }

    return responseData;
}

export async function getMe(
    userDataSetter: Dispatch<SetStateAction<UserData | null>>,
    userSettingsDataSetter?: Dispatch<SetStateAction<UserSettings | null>>
) {
    try {
        const token = await SecureStore.getItemAsync('userToken');

        if(!token) {
            throw new Error('No authorization token found. Please log in.');
        }

        const response = await fetch(URANUS_URL + '/api/me', {
            method: 'GET',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
        });

        if (response.status === 401) {
            throw new Error('Session expired. Please log in again.');
        }

        if (!response.ok) {
            throw new Error('Failed to load secure data.');
        }

        const json = await response.json();

        userDataSetter(json);
        if (userSettingsDataSetter) {
            userSettingsDataSetter(json.settings);
        }
        
    } catch (error: any) {
        console.error("updateUserSettings error:", error);
        throw error;
    }
}

export async function updateMe({
    userId,
    userName,
    userEmail,
    image,
}: {
    userId: number;
    userName?: string;
    userEmail?: string;
    image?: ImagePicker.ImagePickerAsset | null;
}) {
    const token = await SecureStore.getItemAsync('userToken');

    if (!token) {
        throw new Error('No authorization token found. Please log in.');
    }

    const formData = new FormData();

    formData.append('_method', 'PATCH');

    if (userName !== undefined) {
        formData.append('name', userName);
    }

    if (userEmail !== undefined) {
        formData.append('email', userEmail);
    }

    if (image?.uri) {
        const file = new File(image.uri);
        formData.append('image', file);
    }

    const response = await fetch(
        `${URANUS_URL}/api/users/${userId}`,
        {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: formData,
        }
    );

    const responseData = await response.json();

    if (response.status === 401) {
        throw new Error('Session expired. Please log in again.');
    }

    if (!response.ok) {
        throw new Error(
            responseData.message ?? 'Failed to update profile.'
        );
    }

    return responseData;
}

export async function fetchOrgDashboard(
    orgDashboardDataSetter: Dispatch<
        SetStateAction<OrganizationDashboardData[] | undefined>
    >
) {
    try {
        const token = await SecureStore.getItemAsync('userToken');

        if (!token) {
            throw new Error('No authorization token found. Please log in.');
        }

        const response = await fetch(
            URANUS_URL + '/api/organizations/dashboard',
            {
                method: 'GET',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
            }
        );

        if (response.status === 401) {
            throw new Error('Session expired. Please log in again.');
        }

        if (!response.ok) {
            throw new Error('Failed to load organization dashboard.');
        }

        const json = await response.json();

        orgDashboardDataSetter(json.data);
    } catch (error: any) {
        console.error('fetchOrgDashboard error:', error);
        throw error;
    }
}

export async function fetchSelectedOrgSummary(
    organizationId: number | null,
    dataSummarySetter: Dispatch<
        SetStateAction<SelectedOrgDashboardData | undefined>
    >
) {
    try {
        const token = await SecureStore.getItemAsync('userToken');

        if (!token) {
            throw new Error('No authorization token found. Please log in.');
        }

        const response = await fetch(
            URANUS_URL +
                `/api/organizations/${organizationId}/selected/dashboard`,
            {
                method: 'GET',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
            }
        );

        if (response.status === 401) {
            throw new Error('Session expired. Please log in again.');
        }

        if (!response.ok) {
            throw new Error('Failed to load organization summary data.');
        }

        const json = await response.json();

        console.log("Reached Here");
        console.log(json.data);

        dataSummarySetter(json.data);
    } catch (error: any) {
        console.error('fetchOrgMembersSummary error:', error);
        throw error;
    }
}

export async function fetchUserSettings(
    loadingSetter: Dispatch<SetStateAction<boolean>>,
    errorSetter: Dispatch<SetStateAction<string | null>>,
    userSettingsSetter: Dispatch<SetStateAction<UserSettings | null>>
) {
    try {
        if (loadingSetter) loadingSetter(true)
        if (errorSetter) errorSetter(null)

        const token = await SecureStore.getItemAsync('userToken');

        if(!token) {
            throw new Error('No authorization token found. Please log in.');
        }

        const response = await fetch(URANUS_URL + '/api/user-settings', {
            method: 'GET',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
        });

        if (response.status === 401) {
            throw new Error('Session expired. Please log in again.');
        }

        if (!response.ok) {
            throw new Error('Failed to load secure data.');
        }

        const json = await response.json();
        userSettingsSetter(json.settings);

    } catch (error: any) {
        if (errorSetter) errorSetter(error.message || 'An error occurred');
    } finally {
        if (loadingSetter) loadingSetter(false);
    }
}

export async function updateUserSettings(
    userSettings: UserSettings
) {
    try {
        const token = await SecureStore.getItemAsync("userToken");

        if (!token) {
            throw new Error("No authentication token found.");
        }

        // console.log("Sending settings:", userSettings);

        const response = await fetch(
            URANUS_URL + "/api/user-settings",
            {
                method: "PUT",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(userSettings),
            }
        );

        const data = await response.json();

        // console.log("Update response:", data);

        if (!response.ok) {
            throw new Error(
                data.message || "Failed to update user settings."
            );
        }

        return data.settings;
    } catch (error) {
        console.error("updateUserSettings error:", error);
        throw error;
    }
}

export async function fetchOrganizations(
    organizationSetter: Dispatch<SetStateAction<OrganizationData[]>>
) {
    const token = await SecureStore.getItemAsync('userToken');

    if(!token) {
        throw new Error('No authorization token found. Please log in.');
    }

    const response = await fetch(URANUS_URL + '/api/organizations', {
        method: 'GET',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },

    });

    if(response.status === 500) {
        console.log("Reached");
        throw new Error('This is a test error');
    }

    if (response.status === 401) {
        throw new Error('Session expired. Please log in again.');
    }

    if (!response.ok) {
        throw new Error('Failed to load secure data.');
    }

    const json = await response.json();

    organizationSetter(json.data);
}

export async function fetchMemberData(
    memberSetter: Dispatch<SetStateAction<OrganizationMember[]>>,
    roleSetter: Dispatch<SetStateAction<Role[]>>,
    selectedOrganizationId: number
) {
    const token = await SecureStore.getItemAsync('userToken');

    if (!token) {
        throw new Error('No authorization token found. Please log in.');
    }

    const [membersResponse, rolesResponse] = await Promise.all([
        fetch(
            URANUS_URL + `/api/organizations/${selectedOrganizationId}/users`,
            {
                method: 'GET',
                headers: {
                    Accept: 'application/json',
                    Authorization: `Bearer ${token}`,
                },
            }
        ),

        fetch(
            URANUS_URL + '/api/roles',
            {
                method: 'GET',
                headers: {
                    Accept: 'application/json',
                    Authorization: `Bearer ${token}`,
                },
            }
        ),
    ]);

    if (
        membersResponse.status === 401 ||
        rolesResponse.status === 401
    ) {
        throw new Error('Session expired. Please log in again.');
    }

    if (!membersResponse.ok || !rolesResponse.ok) {
        throw new Error('Failed to load secure data.');
    }

    const membersJson = await membersResponse.json();
    const rolesJson = await rolesResponse.json();

    console.log(membersJson.data);

    memberSetter(membersJson.data);
    roleSetter(rolesJson);

    return {
        members: membersJson.data,
        roles: rolesJson,
    };
}

export async function updateMemberRole(
    role: string,
    memberId: number,
    organizationId: number
) {
    const token = await SecureStore.getItemAsync('userToken');

    if (!token) {
        throw new Error('No authorization token found. Please log in.');
    }

    const response = await fetch(
        URANUS_URL +
            `/api/organizations/${organizationId}/users/${memberId}/role`,
        {
            method: 'PUT',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                role,
            }),
        }
    );

    const data = await response.json();

    console.log(data);

    if (response.status === 401) {
        throw new Error('Session expired. Please log in again.');
    }

    if (!response.ok) {
        throw new Error(
            data.message ?? 'Failed to update member role.'
        );
    }

    return data;
}

export async function updateMemberStatus(
    active: boolean,
    memberId: number,
    organizationId: number
) {
    const token = await SecureStore.getItemAsync('userToken');

    if (!token) {
        throw new Error('No authorization token found. Please log in.');
    }

    const response = await fetch(
        URANUS_URL +
            `/api/organizations/${organizationId}/users/${memberId}/status`,
        {
            method: 'PUT',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                active,
            }),
        }
    );

    const data = await response.json();

    if (response.status === 401) {
        throw new Error('Session expired. Please log in again.');
    }

    if (!response.ok) {
        throw new Error(
            data.message ?? 'Failed to update member status.'
        );
    }

    return data;
}

export async function inviteMember(
    email: string,
    role: string,
    organizationId: number
) {
    const token = await SecureStore.getItemAsync('userToken');

    if (!token) {
        throw new Error('No authorization token found. Please log in.');
    }

    const response = await fetch(
        URANUS_URL + `/api/organizations/${organizationId}/invitations`,
        {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                email,
                role,
            }),
        }
    );

    const data = await response.json();

    if (response.status === 401) {
        throw new Error('Session expired. Please log in again.');
    }

    if (!response.ok) {
        throw new Error(
            data.message ?? 'Failed to send invitation.'
        );
    }

    return data;
}

export async function deleteOrganization(
    organizationId: number
) {
    const token = await SecureStore.getItemAsync('userToken');

    if (!token) {
        throw new Error('No authorization token found. Please log in.');
    }

    const response = await fetch(
        URANUS_URL + `/api/organizations/${organizationId}`,
        {
            method: 'DELETE',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
        }
    );

    const data = await response.json();

    if (response.status === 401) {
        throw new Error('Session expired. Please log in again.');
    }

    if (!response.ok) {
        throw new Error(
            data.message ?? 'Failed to delete organization.'
        );
    }

    return data;
}

export async function updateOrganization(
    orgName: string,
    orgDesc: string,
    toEditOrgId: number
) {
    const token = await SecureStore.getItemAsync('userToken');

    if (!token) {
        throw new Error('No authorization token found. Please log in.');
    }

    const response = await fetch(
        URANUS_URL + `/api/organizations/${toEditOrgId}`,
        {
            method: 'PATCH',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                name: orgName,
                description: orgDesc,
            }),
        }
    );

    const data = await response.json();

    if (response.status === 401) {
        throw new Error('Session expired. Please log in again.');
    }

    if (!response.ok) {
        throw new Error(
            data.message ?? 'Failed to update organization.'
        );
    }

    return data;
}

export async function createOrganization(
    orgName: string,
    orgDesc: string
) {
    const token = await SecureStore.getItemAsync('userToken');

    if (!token) {
        throw new Error('No authorization token found. Please log in.');
    }

    const response = await fetch(
        URANUS_URL + '/api/organizations',
        {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                name: orgName,
                description: orgDesc,
            }),
        }
    );

    const data = await response.json();

    if (response.status === 401) {
        throw new Error('Session expired. Please log in again.');
    }

    if (!response.ok) {
        throw new Error(
            data.message ?? 'Failed to create organization.'
        );
    }

    return data;
}

export async function fetchLivestockData(
    selectedOrganizationId: number,
    livestockSetter: Dispatch<SetStateAction<LivestockData[]>>
) {
    const token = await SecureStore.getItemAsync('userToken');

    if (!token) {
        throw new Error('No authorization token found. Please log in.');
    }

    const response = await fetch(
        URANUS_URL +
            `/api/organizations/${selectedOrganizationId}/livestocks`,
        {
            method: 'GET',
            headers: {
                Accept: 'application/json',
                Authorization: `Bearer ${token}`,
            },
        }
    );

    if (response.status === 401) {
        throw new Error('Session expired. Please log in again.');
    }

    if (!response.ok) {
        throw new Error('Failed to load secure data.');
    }

    const json = await response.json();

    livestockSetter(json.data);
}

// api/organizations/{organization}/livestocks/{livestock}

export async function fetchIndividualLivestock(
    livestockSetter: Dispatch<SetStateAction<LivestockData | undefined>>,
    livestockId: number,
    selectedOrganizationId: number
) {
    const token = await SecureStore.getItemAsync("userToken");

    if (!token) {
        throw new Error(
            "No authorization token found. Please log in."
        );
    }

    const response = await fetch(
        URANUS_URL +
            `/api/organizations/${selectedOrganizationId}/livestocks/${livestockId}`,
        {
            method: "GET",
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
            },
        }
    );

    if (response.status === 401) {
        throw new Error(
            "Session expired. Please log in again."
        );
    }

    if (!response.ok) {
        throw new Error("Failed to load secure data.");
    }

    const data = await response.json();

    livestockSetter(data.data);
}

export async function fetchLivestockProfileData(
    livestockProfileSetter: Dispatch<SetStateAction<LivestockProfileData[]>>,
    selectedOrganizationId: number
) {
    const token = await SecureStore.getItemAsync('userToken');

    if (!token) {
        throw new Error('No authorization token found. Please log in.');
    }

    const response = await fetch(
        URANUS_URL +
            `/api/organizations/${selectedOrganizationId}/livestock-profiles`,
        {
            method: 'GET',
            headers: {
                Accept: 'application/json',
                Authorization: `Bearer ${token}`,
            },
        }
    );

    if (response.status === 401) {
        throw new Error('Session expired. Please log in again.');
    }

    if (!response.ok) {
        throw new Error('Failed to load secure data.');
    }

    const data = await response.json();

    livestockProfileSetter(data.data);
}

export async function fetchIndividualLivestockProfile(
    profileSetter: Dispatch<SetStateAction<LivestockProfileData | undefined>>,
    profileId: number,
    selectedOrganizationId: number
) {
    const token = await SecureStore.getItemAsync("userToken");

    if (!token) {
        throw new Error(
            "No authorization token found. Please log in."
        );
    }

    const response = await fetch(
        URANUS_URL +
            `/api/organizations/${selectedOrganizationId}/livestock-profiles/${profileId}`,
        {
            method: "GET",
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
            },
        }
    );

    if (response.status === 401) {
        throw new Error(
            "Session expired. Please log in again."
        );
    }

    if (!response.ok) {
        throw new Error("Failed to load secure data.");
    }

    const data = await response.json();

    profileSetter(data.data);
}

type BaseLivestockParams = {
    selectedOrganizationId: number;
    image: ImagePicker.ImagePickerAsset | null;
    notify: boolean;
    frequency: 'daily' | 'weekly' | undefined;
    notificationTime: Date | undefined;
    liveStockName: string;
    description: string;
    speciesName: string | undefined;
    minTemp: number | undefined;
    maxTemp: number | undefined;
    tempUnit: TempUnit;
    minPh: number | undefined;
    maxPh: number | undefined;
};

type PlantLivestockParams = BaseLivestockParams & {
    livestockType: "plant";
    harvestDays: number | undefined;
    nurseryDays: number | undefined;
};

type FishLivestockParams = BaseLivestockParams & {
    livestockType: "fish";
    growthDays: number | undefined;
    age: number | undefined;
};

type CreateLivestockParams =
    | PlantLivestockParams
    | FishLivestockParams;

export async function createLivestock(
    params: CreateLivestockParams
) {
    const {
        livestockType,
        selectedOrganizationId,
        image,
        liveStockName,
        description,
        speciesName,
        minTemp,
        maxTemp,
        tempUnit,
        minPh,
        maxPh,
        notify,
        frequency,
        notificationTime,
    } = params;

    const token = await SecureStore.getItemAsync("userToken");

    if (!token) {
        throw new Error(
            "No authorization token found. Please log in."
        );
    }

    const formData = new FormData();

    formData.append("livestock_name", liveStockName);
    formData.append("type", livestockType);
    formData.append("species_name", speciesName ?? "");
    formData.append("description", description);

    // Laravel boolean validation
    formData.append("notify", notify ? "1" : "0");

    // Only send notification settings when notifications are enabled
    if (notify) {
        if (!frequency || !notificationTime) {
            throw new Error(
                "Frequency and notification time are required when notifications are enabled."
            );
        }

        formData.append("frequency", frequency);

        // Convert Date to H:i format expected by Laravel
        const formattedTime = notificationTime.toLocaleTimeString(
            "en-US",
            {
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
            }
        );

        formData.append(
            "notification_time",
            formattedTime
        );
    }

    if (image?.uri) {
        const file = new File(image.uri);
        formData.append("image", file);
    }

    if (livestockType === "plant") {
        const { harvestDays, nurseryDays } = params;

        const data = {
            harvest_days: harvestDays,
            phase: "nursery",
            phase_changed_on: null,
            ideal_temp: {
                tempUnit,
                min: minTemp,
                max: maxTemp,
            },
            ph_range: {
                min: minPh,
                max: maxPh,
            },
            nursery_days: nurseryDays,
        };

        formData.append("data", JSON.stringify(data));
    } else {
        const { growthDays, age } = params;

        const data = {
            growth_days: growthDays,
            age,
            ideal_temp: {
                tempUnit,
                min: minTemp,
                max: maxTemp,
            },
            ph_range: {
                min: minPh,
                max: maxPh,
            },
        };

        formData.append("data", JSON.stringify(data));
    }

    const response = await fetch(
        `${URANUS_URL}/api/organizations/${selectedOrganizationId}/livestocks`,
        {
            method: "POST",
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: formData,
        }
    );

    const responseData = await response.json();

    console.log(responseData);

    if (response.status === 401) {
        throw new Error(
            "Session expired. Please log in again."
        );
    }

    if (!response.ok) {
        throw new Error(
            responseData.message ??
                "Failed to create livestock"
        );
    }

    return responseData;
}

type BaseLivestockProfileParams = {
    selectedOrganizationId: number;
    description: string;
    speciesName: string | undefined;
    minTemp: number | undefined;
    maxTemp: number | undefined;
    tempUnit: TempUnit;
    minPh: number | undefined;
    maxPh: number | undefined;
};

type PlantLivestockProfileParams = BaseLivestockProfileParams & {
    livestockType: "plant";
    harvestDays: number | undefined;
    nurseryDays: number | undefined;
};

type FishLivestockProfileParams = BaseLivestockProfileParams & {
    livestockType: "fish";
    growthDays: number | undefined;
    age: number | undefined;
};

type LivestockProfileParams =
    | PlantLivestockProfileParams
    | FishLivestockProfileParams;

export async function createLivestockProfile(
    params: LivestockProfileParams
) {
    const {
        livestockType,
        selectedOrganizationId,
        description,
        speciesName,
        minTemp,
        maxTemp,
        tempUnit,
        minPh,
        maxPh,
    } = params;

    const token = await SecureStore.getItemAsync("userToken");

    if (!token) {
        throw new Error(
            "No authorization token found. Please log in."
        );
    }

    const formData = new FormData();

    formData.append("type", livestockType);
    formData.append("species_name", speciesName ?? "");
    formData.append("description", description);

    if (livestockType === "plant") {
        const { harvestDays, nurseryDays } = params;

        const data = {
            harvest_days: harvestDays,
            phase: "nursery",
            phase_changed_on: null,
            ideal_temp: {
                tempUnit,
                min: minTemp,
                max: maxTemp,
            },
            ph_range: {
                min: minPh,
                max: maxPh,
            },
            nursery_days: nurseryDays,
        };

        formData.append("data", JSON.stringify(data));
    } else {
        const { growthDays, age } = params;

        const data = {
            growth_days: growthDays,
            age,
            ideal_temp: {
                tempUnit,
                min: minTemp,
                max: maxTemp,
            },
            ph_range: {
                min: minPh,
                max: maxPh,
            },
        };

        formData.append("data", JSON.stringify(data));
    }

    const response = await fetch(
        `${URANUS_URL}/api/organizations/${selectedOrganizationId}/livestock-profiles`,
        {
            method: "POST",
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: formData,
        }
    );

    const responseData = await response.json();

    if (response.status === 401) {
        throw new Error("Session expired. Please log in again.");
    }

    if (!response.ok) {
        throw new Error(
            responseData.message ??
                "Failed to create livestock profile"
        );
    }

    return responseData;
}


export async function deleteLivestockProfile(
    livestockProfileId: number,
    selectedOrganizationId: number
) {
    const token = await SecureStore.getItemAsync("userToken");

    if (!token) {
        throw new Error(
            "No authorization token found. Please log in."
        );
    }

    const response = await fetch(
        URANUS_URL +
            `/api/organizations/${selectedOrganizationId}/livestock-profiles/${livestockProfileId}`,
        {
            method: "DELETE",
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
            },
        }
    );

    if (response.status === 401) {
        throw new Error("Session expired. Please log in again.");
    }

    if (!response.ok) {
        const data = await response.json();

        throw new Error(
            data.message ?? "Failed to delete livestock profile"
        );
    }

    return true;
}

export async function fetchSensorChartLink(
    loadingSetter: Dispatch<SetStateAction<boolean>>,
    errorSetter: Dispatch<SetStateAction<string | null>>,
    chartLinkSetter: Dispatch<SetStateAction<string | undefined>>,
    sensorId: number | undefined,
    selectedOrganizationId: number | null,
) {
    try {
        if (loadingSetter) loadingSetter(true)
        if (errorSetter) errorSetter(null)

        const token = await SecureStore.getItemAsync('userToken');

        if(!token) {
            throw new Error('No authorization token found. Please log in.');
        }

        const sensorChartLinkResponse = await fetch(URANUS_URL + `/api/organizations/${selectedOrganizationId}/sensors/${sensorId}/chart-link`, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
        })

        if (sensorChartLinkResponse.status === 401) {
            throw new Error('Session expired. Please log in again.');
        }

        if (!sensorChartLinkResponse.ok) {
            throw new Error('Failed to load secure data.');
        }

        const sensorChartLinkJson = await sensorChartLinkResponse.json();
        // console.log("Sensor Chart Link JSON:", sensorChartLinkJson);
        chartLinkSetter(sensorChartLinkJson.url)
    } catch (error: any) {
        if(errorSetter) errorSetter(error.message || 'An error occurred');
    } finally {
        if(loadingSetter) loadingSetter(false);
    }
}

export async function fetchAnalyticsWebViewLink(organizationId: number): Promise<string> {
    const token = await SecureStore.getItemAsync('userToken');

    if (!token) {
        throw new Error('No authorization token found. Please log in.');
    }

    const response = await fetch(
        `${URANUS_URL}/api/organizations/${organizationId}/analytics-webview-link`,
        {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                Authorization: `Bearer ${token}`,
            },
        },
    );

    if (response.status === 401) {
        throw new Error('Session expired. Please log in again.');
    }

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message ?? 'Failed to open analytics.');
    }

    if (typeof data.url !== 'string') {
        throw new Error('The server did not return an analytics link.');
    }

    return data.url;
}

type UpdateLivestockProfileParams = {
    selectedOrganizationId: number;
    profileId: number;
    description: string;
    speciesName: string | undefined;
    minTemp: number | undefined;
    maxTemp: number | undefined;
    tempUnit: TempUnit;
    minPh: number | undefined;
    maxPh: number | undefined;
} & (
    | {
        livestockType: "plant";
        harvestDays: number | undefined;
        nurseryDays: number | undefined;
    }
    | {
        livestockType: "fish";
        growthDays: number | undefined;
        age: number | undefined;
    }
);

export async function updateLivestockProfile(
    params: UpdateLivestockProfileParams
) {
    const {
        selectedOrganizationId,
        profileId,
        description,
        livestockType,
        minTemp,
        maxTemp,
        tempUnit,
        minPh,
        maxPh,
    } = params;

    const token = await SecureStore.getItemAsync("userToken");

    if (!token) {
        throw new Error(
            "No authorization token found. Please log in."
        );
    }

    const formData = new FormData();

    formData.append("description", description);

    if (livestockType === "plant") {
        const { harvestDays, nurseryDays } = params;

        const data = {
            harvest_days: harvestDays,
            phase: "nursery",
            phase_changed_on: null,
            ideal_temp: {
                tempUnit,
                min: minTemp,
                max: maxTemp,
            },
            ph_range: {
                min: minPh,
                max: maxPh,
            },
            nursery_days: nurseryDays,
        };

        formData.append("data", JSON.stringify(data));
    } else {
        const { growthDays, age } = params;

        const data = {
            growth_days: growthDays,
            age,
            ideal_temp: {
                tempUnit,
                min: minTemp,
                max: maxTemp,
            },
            ph_range: {
                min: minPh,
                max: maxPh,
            },
        };

        formData.append("data", JSON.stringify(data));
    }

    formData.append("_method", "PATCH");

    const response = await fetch(
        `${URANUS_URL}/api/organizations/${selectedOrganizationId}/livestock-profiles/${profileId}`,
        {
            method: "POST",
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: formData,
        }
    );

    const responseData = await response.json();

    if (response.status === 401) {
        throw new Error("Session expired. Please log in again.");
    }

    if (!response.ok) {
        throw new Error(
            responseData.message ?? "Failed to update livestock profile"
        );
    }

    return responseData;
}

export async function proceedToNextPhase(
    livestockId: number,
    selectedOrganizationId: number
) {
    const token = await SecureStore.getItemAsync('userToken');

    if (!token) {
        throw new Error(
            'No authorization token found. Please log in.'
        );
    }

    const response = await fetch(
        URANUS_URL +
            `/api/organizations/${selectedOrganizationId}/livestocks/${livestockId}/change-phase`,
        {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                Authorization: `Bearer ${token}`,
            },
        }
    );

    const data = await response.json();

    console.log(data)

    if (response.status === 401) {
        throw new Error(
            'Session expired. Please log in again.'
        );
    }

    if (!response.ok) {
        throw new Error(
            data.message ?? 'Failed to proceed to next phase'
        );
    }

    return data;
}

export async function harvestLivestock(
    livestockId: number,
    selectedOrganizationId: number
) {
    const token = await SecureStore.getItemAsync('userToken');

    if (!token) {
        throw new Error(
            'No authorization token found. Please log in.'
        );
    }

    const response = await fetch(
        URANUS_URL +
            `/api/organizations/${selectedOrganizationId}/livestocks/${livestockId}/toggle-harvest`,
        {
            method: 'PATCH',
            headers: {
                Accept: 'application/json',
                Authorization: `Bearer ${token}`,
            },
        }
    );

    const data = await response.json();

    if (response.status === 401) {
        throw new Error(
            'Session expired. Please log in again.'
        );
    }

    if (!response.ok) {
        throw new Error(
            data.message ?? 'Failed to harvest livestock'
        );
    }

    return data;
}

export async function fetchLivestockLogData(
    livestockId: number,
    livestockLogsSetter: Dispatch<SetStateAction<LivestockLogData[]>>
) {
    const token = await SecureStore.getItemAsync("userToken");

    if (!token) {
        throw new Error(
            "No authorization token found. Please log in."
        );
    }

    const response = await fetch(
        URANUS_URL + `/api/livestocks/${livestockId}/logs`,
        {
            method: "GET",
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
            },
        }
    );

    if (response.status === 401) {
        throw new Error(
            "Session expired. Please log in again."
        );
    }

    if (!response.ok) {
        throw new Error("Failed to load secure data.");
    }

    const data = await response.json();

    livestockLogsSetter(data.data);
}

export async function resolveConcernLog(
    livestockId: number,
    logId: number,
    actionTaken: string
) {
    const token = await SecureStore.getItemAsync("userToken");

    if (!token) {
        throw new Error(
            "No authorization token found. Please log in."
        );
    }

    const response = await fetch(
        URANUS_URL + `/api/livestocks/${livestockId}/logs/${logId}`,
        {
            method: "PATCH",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                data: {
                    action_taken: actionTaken,
                },
            }),
        }
    );

    const data = await response.json();

    if (response.status === 401) {
        throw new Error(
            "Session expired. Please log in again."
        );
    }

    if (!response.ok) {
        throw new Error(
            data.message ?? "Failed to resolve concern"
        );
    }

    return data;
}

type BaseLivestockLogParams = {
    selectedLivestockId: number;
    image: ImagePicker.ImagePickerAsset | null;
    logTitle: string;
    logDescription: string;
};

type LogLivestockLogParams = BaseLivestockLogParams & {
    logType: "log";
};

type ConcernLivestockLogParams = BaseLivestockLogParams & {
    logType: "concern";
    concernSeverity:
        | "low"
        | "moderate"
        | "high"
        | "critical"
        | undefined;
};

type CreateLivestockLogParams =
    | LogLivestockLogParams
    | ConcernLivestockLogParams;

export async function createLivestockLog(
    params: CreateLivestockLogParams
) {
    const {
        logType,
        selectedLivestockId,
        image,
        logTitle,
        logDescription,
    } = params;

    const token = await SecureStore.getItemAsync("userToken");

    if (!token) {
        throw new Error(
            "No authorization token found. Please log in."
        );
    }

    const formData = new FormData();

    formData.append("type", logType);

    if (image?.uri) {
        const file = new File(image.uri);

        formData.append("image", file);
    }

    if (logType === "log") {
        const data = {
            title: logTitle,
            description: logDescription,
        };

        formData.append("data", JSON.stringify(data));
    } else {
        const { concernSeverity } = params;

        const data = {
            title: logTitle,
            description: logDescription,
            severity: concernSeverity,
            status: "open",
            action_taken: null,
        };

        formData.append("data", JSON.stringify(data));
    }

    const response = await fetch(
        URANUS_URL +
            `/api/livestocks/${selectedLivestockId}/logs`,
        {
            method: "POST",
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: formData,
        }
    );

    const responseData = await response.json();

    console.log(responseData);

    if (response.status === 401) {
        throw new Error(
            "Session expired. Please log in again."
        );
    }

    if (!response.ok) {
        throw new Error(
            responseData.message ?? "Failed to create log"
        );
    }

    return responseData;
}

export async function getMyOrgRole(
    selectedOrganizationId: number,
    userRoleSetter: Dispatch<SetStateAction<UserOrgRoleResponse | undefined>>
) {
    const token = await SecureStore.getItemAsync("userToken");

    if (!token) {
        throw new Error(
            "No authorization token found. Please log in."
        );
    }

    const response = await fetch(
        URANUS_URL +
            `/api/organizations/${selectedOrganizationId}/my-role`,
        {
            method: "GET",
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
            },
        }
    );

    if (response.status === 401) {
        throw new Error(
            "Session expired. Please log in again."
        );
    }

    if (!response.ok) {
        throw new Error("Failed to load secure data.");
    }

    const data = await response.json();

    userRoleSetter(data.data);
}

export async function deleteLivestockLog(
    livestockId: number,
    logId: number
) {
    const token = await SecureStore.getItemAsync("userToken");

    if (!token) {
        throw new Error(
            "No authorization token found. Please log in."
        );
    }

    const response = await fetch(
        URANUS_URL + `/api/livestocks/${livestockId}/logs/${logId}`,
        {
            method: "DELETE",
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
            },
        }
    );

    if (response.status === 401) {
        throw new Error(
            "Session expired. Please log in again."
        );
    }

    if (!response.ok) {
        const data = await response.json();

        throw new Error(
            data.message ?? "Failed to delete log"
        );
    }

    return true;
}

export async function deleteLivestock(
    livestockId: number,
    selectedOrganizationId: number
) {
    const token = await SecureStore.getItemAsync("userToken");

    if (!token) {
        throw new Error("No authorization token found. Please log in.");
    }

    const response = await fetch(URANUS_URL + `/api/organizations/${selectedOrganizationId}/livestocks/${livestockId}`, {
        method: 'DELETE',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        }
    });

    const data = await response.json();

    if (response.status === 401) {
        throw new Error('Session expired. Please log in again.');
    }

    if (!response.ok) {
        throw new Error(data.message ?? 'Failed to delete livestock');
    }

    return data;
}

export async function registerPushToken(
    pushToken: string,
    platform: string,
    deviceId: string
) {
    const token = await SecureStore.getItemAsync("userToken");

    if (!token) {
        throw new Error(
            "No authorization token found. Please log in."
        );
    }

    const response = await fetch(
        URANUS_URL + "/api/user/push-token",
        {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                push_token: pushToken,
                platform,
                device_id: deviceId,
            }),
        }
    );

    const data = await response.json();

    if (response.status === 401) {
        throw new Error(
            "Session expired. Please log in again."
        );
    }

    if (!response.ok) {
        throw new Error(
            data.message ??
            "Failed to register push notification token."
        );
    }

    return data;
}

export async function fetchSensorData(
    selectedOrganizationId: number,
    sensorSetter: Dispatch<SetStateAction<SensorData[]>>,
) {
    const token = await SecureStore.getItemAsync('userToken');

    if (!token) {
        throw new Error('No authorization token found. Please log in.');
    }

    const response = await fetch(URANUS_URL + `/api/organizations/${selectedOrganizationId}/sensors`, {
        method: 'GET',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
    });

    if (response.status === 401) {
        throw new Error('Session expired. Please log in again.');
    }

    if (!response.ok) {
        throw new Error('Failed to load secure data.');
    }

    const json = await response.json();

    sensorSetter(json.data);
}

export async function sendSensorDeviceCommand(
    selectedOrganizationId: number,
    sensorId: number,
    command: SensorDeviceCommandName,
    parameters: { seconds?: number } = {},
): Promise<SensorDeviceCommandData> {
    const token = await SecureStore.getItemAsync("userToken");

    if (!token) {
        throw new Error("No authorization token found. Please log in.");
    }

    const response = await fetch(
        `${URANUS_URL}/api/organizations/${selectedOrganizationId}/sensors/${sensorId}/commands`,
        {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ command, parameters }),
        },
    );
    const data: {
        data?: SensorDeviceCommandData;
        message?: string;
    } = await response.json();

    if (response.status === 401) {
        throw new Error("Session expired. Please log in again.");
    }

    if (!response.ok) {
        throw new Error(data.message ?? "Failed to send the device command.");
    }

    if (!data.data) {
        throw new Error("The server returned an invalid command response.");
    }

    return data.data;
}

export async function fetchSensorDeviceCommand(
    selectedOrganizationId: number,
    sensorId: number,
    commandId: number,
): Promise<SensorDeviceCommandData> {
    const token = await SecureStore.getItemAsync("userToken");

    if (!token) {
        throw new Error("No authorization token found. Please log in.");
    }

    const response = await fetch(
        `${URANUS_URL}/api/organizations/${selectedOrganizationId}/sensors/${sensorId}/commands/${commandId}`,
        {
            method: "GET",
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
            },
        },
    );
    const data: {
        data?: SensorDeviceCommandData;
        message?: string;
    } = await response.json();

    if (response.status === 401) {
        throw new Error("Session expired. Please log in again.");
    }

    if (!response.ok) {
        throw new Error(data.message ?? "Failed to check the device command.");
    }

    if (!data.data) {
        throw new Error("The server returned an invalid command status.");
    }

    return data.data;
}

export async function logoutUser(
    pushToken: string | null,
    deviceId: string | null
) {
    const token = await SecureStore.getItemAsync('userToken');

    if (!token) {
        throw new Error('No authenticated session found.');
    }

    let storedPushToken = pushToken;

    if (!storedPushToken) {
        try {
            storedPushToken =
                await SecureStore.getItemAsync('pushToken');
        } catch (error) {
            console.error(
                'Unable to load the cached push token for logout:',
                error
            );
        }
    }

    const response = await fetch(
        URANUS_URL + '/api/logout',
        {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                push_token: storedPushToken,
                device_id: deviceId,
            }),
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message ?? 'Failed to log out.');
    }

    return data;
}


export async function deleteAccount(
    password: string,
    userId: number | undefined
) {
    const token = await SecureStore.getItemAsync("userToken");

    if (!token) {
        throw new Error("No authorization token found. Please log in.");
    }

    if (userId === undefined) {
        throw new Error("User ID is missing.");
    }

    const response = await fetch(
        `${URANUS_URL}/api/users/${userId}`,
        {
            method: "DELETE",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ password }),
        }
    );

    // HTTP 204 responses must not be parsed as JSON.
    if (response.status === 204) {
        return { message: "Account deleted successfully." };
    }

    // Read the body as text first to handle empty or non-JSON responses.
    const responseText = await response.text();

    let data: { message?: string; errors?: unknown } = {};

    if (responseText) {
        try {
            data = JSON.parse(responseText);
        } catch {
            if (!response.ok) {
                throw new Error(
                    `Failed to delete account. Server returned HTTP ${response.status}.`
                );
            }
        }
    }

    if (!response.ok) {
        throw new Error(
            data.message ?? "Failed to delete account."
        );
    }

    return data;
}

export async function fetchSensorMaintenanceReminderData(
    selectedOrganizationId: number,
    sensorId: number,
    maintenanceReminderSetter: Dispatch<SetStateAction<SensorMaintenanceReminderData[]>>
) {
    const token = await SecureStore.getItemAsync('userToken');

    if (!token) {
        throw new Error('No authorization token found. Please log in.');
    }

    const response = await fetch(URANUS_URL + `/api/organizations/${selectedOrganizationId}/sensors/${sensorId}/maintenance-reminders`, {
        method: 'GET',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        }
    });

    if (response.status === 401) {
        throw new Error('Session expired. Please log in again.');
    }

    if (!response.ok) {
        throw new Error('Failed to load secure data.');
    }

    const json = await response.json();

    maintenanceReminderSetter(json.data);
}

// export async function fetchIndividualSensorMaintenanceReminder(
//     selectedOrganizationId: number,
//     sensorId: number,
//     reminderId: number,
//     maintenanceReminderSetter: Dispatch<SetStateAction<SensorMaintenanceReminderData | undefined>>
// ) {
//     const token = await SecureStore.getItemAsync('userToken');

//     if (!token) {
//         throw new Error('No authorization token found. Please log in.');
//     }

//     const response = await fetch(URANUS_URL + `/api/organizations/${selectedOrganizationId}/sensors/${sensorId}/maintenance-reminders/${reminderId}`, {
//         method: 'GET',
//         headers: {
//             Accept: 'application/json',
//             'Content-Type': 'application/json',
//             'Authorization': `Bearer ${token}`,
//         }
//     });

//     if (response.status === 401) {
//         throw new Error('Session expired. Please log in again.');
//     }

//     if (!response.ok) {
//         throw new Error('Failed to load secure data.');
//     }

//     const json = await response.json();

//     console.log(json.data);

//     maintenanceReminderSetter(json.data);
// }


export async function fetchIndividualSensorMaintenanceReminder(
    selectedOrganizationId: number,
    sensorId: number,
    reminderId: number,
    maintenanceReminderSetter: Dispatch<
        SetStateAction<SensorMaintenanceReminderData | undefined>
    >
) {
    const token = await SecureStore.getItemAsync("userToken");

    if (!token) {
        throw new Error("No authorization token found. Please log in.");
    }

    const url =
        `${URANUS_URL}/api/organizations/${selectedOrganizationId}` +
        `/sensors/${sensorId}/maintenance-reminders/${reminderId}`;

    console.log("Fetching maintenance reminder:", url);

    const response = await fetch(url, {
        method: "GET",
        headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
        },
    });

    const responseText = await response.text();

    let json: any;

    try {
        json = JSON.parse(responseText);
    } catch {
        console.error("Non-JSON API response:", responseText);
        throw new Error(
            `Invalid API response (HTTP ${response.status}).`
        );
    }

    if (!response.ok) {
        console.error("Maintenance reminder API error:", {
            status: response.status,
            body: json,
        });

        throw new Error(
            json.message ??
                `Failed to load maintenance reminder (HTTP ${response.status}).`
        );
    }

    if (!json.data) {
        console.error("Unexpected API response:", json);
        throw new Error("Maintenance reminder data is missing.");
    }

    console.log("Maintenance reminder data:", json.data);

    maintenanceReminderSetter(json.data);
}


export async function createSensorMaintenanceReminder(
    selectedOrganizationId: number,
    sensorId: number,
    title: string,
    description: string,
    scheduledAt: Date | undefined
) {
    const token = await SecureStore.getItemAsync('userToken');

    if (!token) {
        throw new Error('No authorization token found. Please log in.');
    }

    const response = await fetch(URANUS_URL + `/api/organizations/${selectedOrganizationId}/sensors/${sensorId}/maintenance-reminders`, {
        method: 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
            title,
            description,
            scheduled_at: scheduledAt?.toISOString(),
        }),
    });

    const data = await response.json();

    console.log(data);

    if (response.status === 401) {
        throw new Error('Session expired. Please log in again.');
    }

    if (!response.ok) {
        throw new Error(data.message ?? 'Failed to create maintenance reminder.');
    }

    return data;
}

export async function updateSensorMaintenanceReminder(
    selectedOrganizationId: number,
    sensorId: number,
    reminderId: number,
    title: string,
    description: string,
    scheduledAt: Date | undefined,
    status: 'pending' | 'completed' | 'cancelled'
) {
    const token = await SecureStore.getItemAsync('userToken');

    if (!token) {
        throw new Error('No authorization token found. Please log in.');
    }

    const response = await fetch(URANUS_URL + `/api/organizations/${selectedOrganizationId}/sensors/${sensorId}/maintenance-reminders/${reminderId}`, {
        method: 'PATCH',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
            title,
            description,
            scheduled_at: scheduledAt?.toISOString(),
            status
        }),
    });

    const data = await response.json();

    if (response.status === 401) {
        throw new Error('Session expired. Please log in again.');
    }

    if (!response.ok) {
        throw new Error(data.message ?? 'Failed to update maintenance reminder.');
    }

    return data;
}

export async function updateSensorMaintenanceReminderStatus(
    selectedOrganizationId: number,
    sensorId: number,
    reminderId: number,
    status: 'pending' | 'completed' | 'cancelled'
) {
    const token = await SecureStore.getItemAsync('userToken');

    if (!token) {
        throw new Error('No authorization token found. Please log in.');
    }

    const response = await fetch(
        URANUS_URL + `/api/organizations/${selectedOrganizationId}/sensors/${sensorId}/maintenance-reminders/${reminderId}`,
        {
            method: 'PATCH',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({
                status,
            }),
        }
    );

    const data = await response.json();

    if (response.status === 401) {
        throw new Error('Session expired. Please log in again.');
    }

    if (!response.ok) {
        throw new Error(data.message ?? 'Failed to update maintenance reminder status.');
    }

    return data;
}

export async function deleteSensorMaintenanceReminder(
    selectedOrganizationId: number | null,
    sensorId: number,
    reminderId: number
) {
    const token = await SecureStore.getItemAsync('userToken');

    if (!token) {
        throw new Error('No authorization token found. Please log in.');
    }

    const response = await fetch(URANUS_URL + `/api/organizations/${selectedOrganizationId}/sensors/${sensorId}/maintenance-reminders/${reminderId}`, {
        method: 'DELETE',
        headers: {
            'Authorization': `Bearer ${token}`,
        },
    });

    const data = await response.json();

    if (response.status === 401) {
        throw new Error('Session expired. Please log in again.');
    }

    if (!response.ok) {
        throw new Error('Failed to delete maintenance reminder.');
    }

    return data;
}

export async function updateLivestockImage(
    selectedOrganizationId: number,
    livestockId: number,
    image: ImagePicker.ImagePickerAsset
) {
    const token = await SecureStore.getItemAsync("userToken");

    if (!token) {
        throw new Error("No authorization token found. Please log in.");
    }

    const formData = new FormData();

    // This matches the File API approach used in your existing
    // livestock image upload implementation.
    formData.append("image", new File(image.uri));

    // Laravel-compatible method spoofing for multipart uploads.
    formData.append("_method", "PUT");

    const response = await fetch(
        `${URANUS_URL}/api/organizations/${selectedOrganizationId}/livestocks/${livestockId}/image`,
        {
            method: "POST",
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: formData,
        }
    );

    const json = await response.json();

    if (!response.ok) {
        throw new Error(
            json.message || "Failed to update livestock image."
        );
    }

    return json.data;
}

// export async function transferOrgOwnership(
//     selectedOrganizationId: number,
//     targetUserId: number | undefined
// ) {
//     const token = await SecureStore.getItemAsync("userToken");

//     if (!token) {
//         throw new Error("No authorization token found. Please log in.");
//     }

//     const response = await fetch(URANUS_URL + `/api/organizations/${selectedOrganizationId}/transfer-ownership`, {
//         method: "PUT",
//         headers: {
//             Accept: "application/json",
//             Authorization: `Bearer ${token}`,
//         },
//         body: JSON.stringify({
//             user_id: targetUserId
//         })
//     })

//     const data = await response.json();

//     if (response.status === 401) {
//         throw new Error('Session expired. Please log in again.');
//     }

//     if (!response.ok) {
//         throw new Error('Failed to transfer ownership');
//     }

//     return data;
// }

export async function transferOrgOwnership(
    selectedOrganizationId: number,
    targetUserId: number | undefined
) {
    console.log("========== TRANSFER ORGANIZATION OWNERSHIP ==========");
    console.log("Organization ID:", selectedOrganizationId);
    console.log("Target User ID:", targetUserId);

    try {
        const token = await SecureStore.getItemAsync("userToken");

        console.log("Authorization token exists:", !!token);

        if (!token) {
            throw new Error("No authorization token found. Please log in.");
        }

        if (targetUserId === undefined) {
            throw new Error("Target user ID is undefined.");
        }

        const url =
            `${URANUS_URL}/api/organizations/${selectedOrganizationId}/transfer-ownership`;

        console.log("Request URL:", url);
        console.log("Request Method: PUT");
        console.log("Request Body:", {
            user_id: targetUserId,
        });

        const response = await fetch(url, {
            method: "PUT",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                user_id: targetUserId,
            }),
        });

        console.log("========== BACKEND RESPONSE ==========");
        console.log("HTTP Status:", response.status);
        console.log("HTTP Status Text:", response.statusText);
        console.log("Response URL:", response.url);
        console.log("Response OK:", response.ok);

        // Read the response body as text first so non-JSON errors
        // (such as HTML error pages) can also be logged.
        const responseText = await response.text();

        console.log("Raw Backend Response:", responseText);

        let data: any;

        try {
            data = responseText ? JSON.parse(responseText) : null;
        } catch (parseError) {
            console.error("Failed to parse backend response as JSON:", parseError);
            console.error("Backend returned a non-JSON response.");
        }

        console.log("Parsed Backend Response:", data);

        if (response.status === 401) {
            throw new Error(
                data?.message || "Session expired. Please log in again."
            );
        }

        if (!response.ok) {
            console.error("Ownership transfer failed:", {
                status: response.status,
                statusText: response.statusText,
                response: data ?? responseText,
            });

            throw new Error(
                data?.message ||
                `Failed to transfer ownership. HTTP ${response.status}`
            );
        }

        console.log("Ownership transfer successful:", data);
        console.log("====================================================");

        return data;
    } catch (error) {
        console.error("========== OWNERSHIP TRANSFER ERROR ==========");
        console.error("Error:", error);

        if (error instanceof Error) {
            console.error("Error Message:", error.message);
        }

        console.error("================================================");

        throw error;
    }
}

export async function updateSensor(
    selectedOrganizationId: number,
    sensorId: number,
    sensorName: string
) {
    const token = await SecureStore.getItemAsync('userToken');

    if (!token) {
        throw new Error('No authorization token found. Please log in.');
    }

    const response = await fetch(URANUS_URL + `/api/organizations/${selectedOrganizationId}/sensors/${sensorId}`, {
        method: 'PATCH',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
            name: sensorName,
        }),
    });

    const data = await response.json();

    if (response.status === 401) {
        throw new Error('Session expired. Please log in again.');
    }

    if (!response.ok) {
        throw new Error(data.message ?? 'Failed to update sensor.');
    }

    return data;
}

export async function deleteSensor(
    selectedOrganizationId: number,
    sensorId: number
) {
    const token = await SecureStore.getItemAsync('userToken');

    if (!token) {
        throw new Error('No authorization token found. Please log in.');
    }

    const response = await fetch(URANUS_URL + `/api/organizations/${selectedOrganizationId}/sensors/${sensorId}`, {
        method: 'DELETE',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
    });

    const data = await response.json();

    if (response.status === 401) {
        throw new Error('Session expired. Please log in again.');
    }

    if (!response.ok) {
        throw new Error(data.message ?? 'Failed to delete sensor.');
    }

    return data;
}

export async function getOrganizationActivityLogs(
    organizationId: number,
    page: number = 1,
    category?: OrganizationActivityCategory
): Promise<PaginatedOrganizationActivityLogs> {
    const token = await SecureStore.getItemAsync("userToken");

    if (!token) {
        throw new Error("No authorization token found. Please log in.");
    }

    const query = new URLSearchParams({ page: String(page) });

    if (category) {
        query.set("category", category);
    }

    const response = await fetch(
        `${URANUS_URL}/api/organizations/${organizationId}/activity?${query.toString()}`,
        {
            method: "GET",
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
            },
        }
    );

    if (response.status === 401) {
        throw new Error("Session expired. Please log in again.");
    }

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message ?? "Failed to load organization activity.");
    }

    return data;
}

export async function getNotifications(
    page: number = 1
): Promise<PaginatedMobileNotifications> {
    const token = await SecureStore.getItemAsync("userToken");

    if (!token) {
        throw new Error("No authorization token found. Please log in.");
    }

    const response = await fetch(
        `${URANUS_URL}/api/notifications?page=${page}`,
        {
            method: "GET",
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
            },
        }
    );

    if (response.status === 401) {
        throw new Error("Session expired. Please log in again.");
    }

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message ?? "Failed to load notifications.");
    }

    return data;
}

export async function markNotificationRead(notificationId: string): Promise<void> {
    const token = await SecureStore.getItemAsync("userToken");

    if (!token) {
        throw new Error("No authorization token found. Please log in.");
    }

    const response = await fetch(
        `${URANUS_URL}/api/notifications/${notificationId}/read`,
        {
            method: "POST",
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
            },
        }
    );

    if (response.status === 401) {
        throw new Error("Session expired. Please log in again.");
    }

    if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message ?? "Failed to mark notification as read.");
    }
}

export async function respondToOrganizationInvitation(
    organizationId: number,
    invitationId: number,
    decision: "accept" | "decline"
): Promise<"accepted" | "declined"> {
    const token = await SecureStore.getItemAsync("userToken");

    if (!token) {
        throw new Error("No authorization token found. Please log in.");
    }

    const response = await fetch(
        `${URANUS_URL}/api/organizations/${organizationId}/invitations/${invitationId}/${decision}`,
        {
            method: "POST",
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
            },
        }
    );

    if (response.status === 401) {
        throw new Error("Session expired. Please log in again.");
    }

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message ?? "Could not respond to invitation.");
    }

    if (data.status !== "accepted" && data.status !== "declined") {
        throw new Error("The server returned an invalid invitation status.");
    }

    return data.status;
}
