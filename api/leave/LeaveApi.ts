import BaseApi from '../common/BaseApi';
import type {
  AddLeaveResponse,
  UpdateLeaveResponse,
  RemoveLeaveResponse,
  GetLeavesForEmployeeResponse,
  GetRemainingLeaveForEmployeeResponse,
  GetLeaveByIdResponse,
  GetAllLeavesResponse,
} from '../../types/models/leave';
import type {
  AddLeaveRequest,
  GetLeavesForEmployeeRequest,
  GetRemainingLeaveForEmployeeRequest,
  RemoveLeaveRequest,
  UpdateLeaveRequest,
  GetLeaveByIdRequest,
  GetAllLeavesRequest,
} from '../../types/schemas/leave';

export default class LeaveApi extends BaseApi {
  add(data: AddLeaveRequest) {
    return this._restClient.clientSideFetch<AddLeaveResponse>('', {
      method: 'POST',
      credentials: 'include',
      body: data,
    });
  }

  getForEmployee(data: GetLeavesForEmployeeRequest) {
    return this._restClient.clientSideFetch<GetLeavesForEmployeeResponse>(
      '/for-employee',
      {
        method: 'GET',
        credentials: 'include',
        query: { ...data },
      }
    );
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
