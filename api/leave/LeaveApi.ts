import BaseApi from '../common/BaseApi';
import type {
    AddLeaveResponse,
    UpdateLeaveResponse,
    RemoveLeaveResponse,
    GetLeavesForEmployeeResponse,
    GetRemainingLeaveForEmployeeResponse,
    GetLeaveByIdResponse,
} from '../../../rcp-types/api/models/leave';
import type {
    AddLeaveRequest,
    GetLeavesForEmployeeRequest,
    GetRemainingLeaveForEmployeeRequest,
    RemoveLeaveRequest,
    UpdateLeaveRequest,
    GetLeaveByIdRequest,
} from '../../../rcp-types/api/schemas/leave';

export default class LeaveApi extends BaseApi {
    add(data: AddLeaveRequest) {
        return this._restClient.clientSideFetch<AddLeaveResponse>('', {
            method: 'POST',
            credentials: 'include',
            body: data,
        });
    }

    getForEmployee(data: GetLeavesForEmployeeRequest) {
        return this._restClient.clientSideFetch<GetLeavesForEmployeeResponse>('', {
            method: 'GET',
            credentials: 'include',
            query: { ...data },
        });
    }

    getById(data: GetLeaveByIdRequest) {
        return this._restClient.clientSideFetch<GetLeaveByIdResponse>(`${data.leaveId}`, {
            method: 'GET',
            credentials: 'include',
        });
    }

    delete(data: RemoveLeaveRequest) {
        return this._restClient.clientSideFetch<RemoveLeaveResponse>(`${data.leaveId}`, {
            method: 'DELETE',
            credentials: 'include',
        });
    }

    update(data: UpdateLeaveRequest) {
        return this._restClient.clientSideFetch<UpdateLeaveResponse>(`${data.leaveId}`, {
            method: 'PATCH',
            credentials: 'include',
            body: { hours: data.hours },
        });
    }

    getRemainingForEmployee(data: GetRemainingLeaveForEmployeeRequest) {
        return this._restClient.clientSideFetch<GetRemainingLeaveForEmployeeResponse>(
            `remaining/${data.employeeId}`,
            {
                method: 'GET',
                credentials: 'include',
            }
        );
    }
}
