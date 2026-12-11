/* core/detect/index.ts: what the detect folder publishes. */

export type { t_detect_file } from "./detect_lines.ts";
export type {
	t_detect_grade, t_detecting, t_evidence, t_finding,
} from "./detect.ts";
export { detect_files } from "./detect.ts";
