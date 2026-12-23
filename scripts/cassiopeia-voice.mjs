// The only prerecorded audio in the portfolio is Cassiopeia's reviewed bank.
// Match the exact path and MP3 contents in both source and output checks.
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';

const approved = Object.freeze({
  bashful: 'ec5c99d24143b787f64feb07f57323bc6f8ce4f567ff6158e3badc0061caf5dd',
  curious: '742cdff0c5cc74b6fe6254b1e1433ea894204779ff051e7348eeaa5518926107',
  excited: '147c0c2ec962bfd59c50c94873caa148757c6bd6ca9fcb7e32f11bde68029c59',
  giggle: '59f27cfb74417a8b10c9a285360a7266d92ca7359be955bd648f82a1a0330a7c',
  idle: '35b38447565b18749d746902015849201cf548b1c400d193e5c0fedb0d66ddf4',
  jump: 'b6b1166afa06dff22a2b94822d610b62d49d9186a0abcf6cd6337c719eec469b',
  look_around: 'ae16ddb5c6251029c14bd0f2d5b7bf938b8737298915582fef8b7d08339a0115',
  pet: '996f42cba8ebfc68796fef680fa16ca7f57ff8e62f7a127799fbbdd215a3a545',
  ponder: '4d05e8b1c7920256438ac0d9db9e8c7eb71d709a3ebbbed6fba726e2f60c0a14',
  review: '5787a857a664c804efb3677b96186a82698942ff3b88c74467e79980a480fa6a',
  run: '3340265ac7e9019bc228a7c703240a032b29af815dd0b2625fb1d50a24fa39eb',
  sad: 'f0ee770cd9a3142c4beb9d7f750cd94e91a350b90c9c07d01288ee9cb613de10',
  sleepy_yawn: '3b69a921ec548ca05b2a8bdf2ecdaa5b3eba2c3b23c4036796d95115a4336b1b',
  thinking: 'd225e972444d59db0aa776857340dedac36ab23d0ff3edcbc792ee34030a3d57',
  twirl: 'e8fcd297ade78529caba0b02b341be0565fffd2055ec7f225ca0e13232ad738d',
  waiting: '22fb2acaa246c94049d9ea31e3193ca05c891c03fc2b90119dcd445a912958b8',
  walk: '825300f47cde2634807029d5cb90f2fe41587a84ccad6bb321dd59f9aae5fa01',
  wave: 'dcfbd9a6fad13e264a6a0107472313b577c1a506d0d176c521c568ad9e27e301',
});

export const cassiCues = Object.keys(approved);
export function isCassiVoice(root, file) {
  const name = cassiCues.find(cue => file === join(root, 'Cassiopeia', 'voice', cue + '.mp3'));
  return !!name && createHash('sha256').update(readFileSync(file)).digest('hex') === approved[name];
}
