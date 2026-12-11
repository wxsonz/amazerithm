/* core/output/index.ts: what the output folder publishes. */

export {
	output_digit_words, output_lines, output_text,
} from "./output_text.ts";
export type { t_output_reading, t_path_check } from "./output_read.ts";
export { output_path_check, output_read } from "./output_read.ts";
