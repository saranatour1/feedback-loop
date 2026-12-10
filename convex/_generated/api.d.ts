/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as api_auth from "../api/auth.js";
import type * as api_feedback from "../api/feedback.js";
import type * as api_sites from "../api/sites.js";
import type * as api_users from "../api/users.js";
import type * as features_auth_index from "../features/auth/index.js";
import type * as features_auth_public from "../features/auth/public.js";
import type * as features_auth_setup from "../features/auth/setup.js";
import type * as features_auth_validators from "../features/auth/validators.js";
import type * as features_feedback_index from "../features/feedback/index.js";
import type * as features_feedback_internal from "../features/feedback/internal.js";
import type * as features_feedback_linq from "../features/feedback/linq.js";
import type * as features_feedback_models from "../features/feedback/models.js";
import type * as features_feedback_public from "../features/feedback/public.js";
import type * as features_feedback_utils from "../features/feedback/utils.js";
import type * as features_feedback_validators from "../features/feedback/validators.js";
import type * as features_sites_index from "../features/sites/index.js";
import type * as features_sites_models from "../features/sites/models.js";
import type * as features_sites_public from "../features/sites/public.js";
import type * as features_sites_utils from "../features/sites/utils.js";
import type * as features_sites_validators from "../features/sites/validators.js";
import type * as features_users_index from "../features/users/index.js";
import type * as features_users_internal from "../features/users/internal.js";
import type * as features_users_models from "../features/users/models.js";
import type * as features_users_public from "../features/users/public.js";
import type * as features_users_validators from "../features/users/validators.js";
import type * as http from "../http.js";
import type * as lib_functions from "../lib/functions.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  "api/auth": typeof api_auth;
  "api/feedback": typeof api_feedback;
  "api/sites": typeof api_sites;
  "api/users": typeof api_users;
  "features/auth/index": typeof features_auth_index;
  "features/auth/public": typeof features_auth_public;
  "features/auth/setup": typeof features_auth_setup;
  "features/auth/validators": typeof features_auth_validators;
  "features/feedback/index": typeof features_feedback_index;
  "features/feedback/internal": typeof features_feedback_internal;
  "features/feedback/linq": typeof features_feedback_linq;
  "features/feedback/models": typeof features_feedback_models;
  "features/feedback/public": typeof features_feedback_public;
  "features/feedback/utils": typeof features_feedback_utils;
  "features/feedback/validators": typeof features_feedback_validators;
  "features/sites/index": typeof features_sites_index;
  "features/sites/models": typeof features_sites_models;
  "features/sites/public": typeof features_sites_public;
  "features/sites/utils": typeof features_sites_utils;
  "features/sites/validators": typeof features_sites_validators;
  "features/users/index": typeof features_users_index;
  "features/users/internal": typeof features_users_internal;
  "features/users/models": typeof features_users_models;
  "features/users/public": typeof features_users_public;
  "features/users/validators": typeof features_users_validators;
  http: typeof http;
  "lib/functions": typeof lib_functions;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  auth: import("@convex-dev/auth/_generated/component.js").ComponentApi<"auth">;
  authPassword: import("@convex-dev/auth/components/password/_generated/component.js").ComponentApi<"authPassword">;
  authUsername: import("@convex-dev/auth/components/username/_generated/component.js").ComponentApi<"authUsername">;
  authPasskey: import("@convex-dev/auth/components/passkey/_generated/component.js").ComponentApi<"authPasskey">;
  authEmail: import("@convex-dev/auth/components/email/_generated/component.js").ComponentApi<"authEmail">;
  resend: import("@convex-dev/resend/_generated/component.js").ComponentApi<"resend">;
  authGithub: import("@convex-dev/auth/components/github/_generated/component.js").ComponentApi<"authGithub">;
  authGoogle: import("@convex-dev/auth/components/google/_generated/component.js").ComponentApi<"authGoogle">;
  authDiscord: import("@convex-dev/auth/components/discord/_generated/component.js").ComponentApi<"authDiscord">;
  workflow: import("@convex-dev/workflow/_generated/component.js").ComponentApi<"workflow">;
  batchWorker: import("@convex-dev/batch-worker/_generated/component.js").ComponentApi<"batchWorker">;
  linq: import("@linqapp/convex/_generated/component.js").ComponentApi<"linq">;
};
