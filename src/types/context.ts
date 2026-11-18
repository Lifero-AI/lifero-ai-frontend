export type PersonalContext = { type: 'personal'; id: string; label: string };
export type OrganizationContext = { type: 'organization'; id: string; label: string; role: string };
export type ActiveContext = PersonalContext | OrganizationContext;
