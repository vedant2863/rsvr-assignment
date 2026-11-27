export class UserController {
  static async getProfile(req, res) {
    return res.json({
      success: true,
      user: {
        id: req.user._id || req.user.id,
        identifier: req.user.identifier,
        identifierType: req.user.identifierType,
        surname: req.user.surname,
        dateOfBirth: req.user.dateOfBirth
      },
      currentSession: {
        deviceId: req.session.deviceId,
        deviceName: req.session.deviceName,
        lastActivityAt: req.session.lastActivityAt
      }
    });
  }
}
