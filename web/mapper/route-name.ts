/** Match the save API's trimmed, 100-byte name limit. Drafts may be unnamed. */
export function routeNameError(name:string):string {
 if(!name.trim())return 'Give your route a name before saving.';
 if(new TextEncoder().encode(name.trim()).length>100)return 'That name is too long. Please shorten it.';
 return '';
}
