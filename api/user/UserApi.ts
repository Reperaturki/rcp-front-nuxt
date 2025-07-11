import BaseApi from "../common/BaseApi";
import type {
  GetMeResponse,
  UpdateMeResponse,
} from "../../../rcp-types/api/models/user";
import type {
  GetMeRequest,
  UpdateMeRequest,
} from "../../../rcp-types/api/schemas/user";

export default class UserApi extends BaseApi {
  me() {
    return this._restClient.serverSideFetch<GetMeResponse>("me", {
      method: "GET",
      credentials: "include",
    });
  }

  updateMe(updateMeData: UpdateMeRequest) {
    return this._restClient.clientSideFetch<UpdateMeResponse>("me", {
      method: "POST",
      credentials: "include",
      body: updateMeData,
    });
  }
}
