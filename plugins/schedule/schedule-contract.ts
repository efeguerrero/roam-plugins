import {
	int,
	method,
	nul,
	obj,
	oneOf,
	PersonId,
	Server,
	SessionId,
	type Static,
	str,
	union,
} from "@earendil-works/pi-roam/v1";
import { schedulePlugin } from "./plugin.ts";

/** Maximum plain text length of one scheduled message. */
export const SCHEDULE_TEXT_MAX = 16_000;

/** Absolute delivery time in milliseconds since epoch; convert from local time on the client. */
const scheduleFields = {
	text: str({ min: 1, max: SCHEDULE_TEXT_MAX }),
	at: int({ min: 1, max: 8_640_000_000_000_000 }),
};

/** A new id for each edit also guards concurrent changes and deduplicates delivery. */
export const ScheduledMessage = obj({ id: str(), ...scheduleFields, status: oneOf("pending", "sending", "failed") });
export type ScheduledMessage = Static<typeof ScheduledMessage>;

/** Result of a conditional schedule change. */
export const ScheduleResult = oneOf("ok", "conflict", "invalid");
/** New messages expect no previous schedule; edits expect its exact id. */
export const ScheduleInput = obj({ expected: union([str(), nul()]), ...scheduleFields });

/** Only the signed-in person's scheduled message in this session. */
export const SessionSchedule = schedulePlugin.remote("session", {
	version: 1,
	params: { session: SessionId },
	hostAddress: () => Server(),
	admission: obj({ person: PersonId, name: str() }),
	state: { current: union([ScheduledMessage, nul()]) },
	methods: { save: method(ScheduleInput, ScheduleResult), cancel: method(obj({ expected: str() }), ScheduleResult) },
});
