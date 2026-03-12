export function getReferenceTone(type) {
  switch (type) {
    case 'space':
      return 'space';
    case 'node':
      return 'node';
    case 'tag':
      return 'tag';
    default:
      return 'default';
  }
}
