export interface iAxios<ParamObjectType = Record<string, unknown>, DataObjectType = unknown> {
  url?: string;
  params?: ParamObjectType;
  data?: DataObjectType;
  method?: string;
  dataType?: string;
}
