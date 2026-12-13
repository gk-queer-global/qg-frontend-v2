/** URL paths of the resource screens, in one place for links and routes. */
export const resourcePaths = {
  list: '/resources',
  submit: '/resources/new',
  detail: (id: string) => `/resources/${encodeURIComponent(id)}`,
  detailPattern: '/resources/:id',
  admin: '/admin/resources',
};
