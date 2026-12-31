// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import "server-only";
import { cache } from "react";
import { isDeviceId as isId } from "@/lib/db/preferences-db";
import { site } from "@/lib/db/site-db";
import type { SharedTrip } from "@/features/shared/shared";

/** Null when there is no such trip. Throws when the database can't be reached. */
export const readTrip = cache(async (id: string) => (isId(id) ? site<SharedTrip | null>("trip_read", { p_id: id }, 5000) : null));
