function toPublicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    profilePicture: user.profilePicture || ''
  };
}

module.exports = { toPublicUser };
