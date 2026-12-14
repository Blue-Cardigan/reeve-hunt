/// <reference path="../worker-configuration.d.ts" />

declare namespace App {
  interface Locals {
    /** Set by src/middleware.ts when a valid session cookie is presented. */
    user?: {
      id: number;
      email: string;
      isAdmin: boolean;
      mustChangePassword: boolean;
    };
  }
}
