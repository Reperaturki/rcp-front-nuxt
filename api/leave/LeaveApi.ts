import BaseApi from '../common/BaseApi';
import type {
  RequestForLeaveResponse,
  UpdateLeaveResponse,
  RemoveLeaveResponse,
  GetRemainingLeaveForEmployeeResponse,
  GetLeaveByIdResponse,
  GetAllLeavesResponse,
  AddLeaveResponse,
} from '../../types/models/leave';
import type {
  RequestForLeaveRequest,
  GetRemainingLeaveForEmployeeRequest,
  RemoveLeaveRequest,
  UpdateLeaveRequest,
  GetLeaveByIdRequest,
  GetAllLeavesRequest,
  AddLeaveRequest,
  UpdateLeaveAdminRequest,
} from '../../types/schemas/leave';

export default class LeaveApi extends BaseApi {
  request(data: RequestForLeaveRequest) {
    return this._restClient.clientSideFetch<RequestForLeaveResponse>('/request', {
      method: 'POST',
      credentials: 'include',
      body: data,
    });
  }

  add(data: AddLeaveRequest) {
    return this._restClient.clientSideFetch<AddLeaveResponse>('/', {
      method: 'POST',
      credentials: 'include',
      body: data,
    });
  }

  getAll(data: GetAllLeavesRequest) {
    return this._restClient.clientSideFetch<GetAllLeavesResponse>('/', {
      method: 'GET',
      credentials: 'include',
      query: { ...data },
    });
  }

  getById(data: GetLeaveByIdRequest) {
    return this._restClient.clientSideFetch<GetLeaveByIdResponse>(
      `${data.leaveId}`,
      {
        method: 'GET',
        credentials: 'include',
      }
    );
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
      body: { isApproved: data.isApproved },
    });
  }

  updateAdmin(data: UpdateLeaveAdminRequest) {
    return this._restClient.clientSideFetch<UpdateLeaveAdminRequest>(
      `/admin/${data.leaveId}`,
      {
        method: 'PATCH',
        credentials: 'include',
        body: {
          startDate: data.startDate,
          endDate: data.endDate,
          newStatus: data.newStatus,
        },
      }
    );
  }
}
