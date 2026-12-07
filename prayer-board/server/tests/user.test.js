const User = require('../models/User');

const PASSWORD = 'Original123';
const NEW_PASSWORD = 'Changed123';

const createUser = () => {
    const user = new User({ displayName: 'Ana', email: 'ana@example.com' });
    user.setPassword(PASSWORD);
    return user;
};

describe('User password invariant', () => {
    it('keeps the stored credential valid when a save does not change the password', async () => {
        const user = await createUser().save();

        user.displayName = 'Ana Maria';
        await user.save();

        const reloaded = await User.findById(user._id);
        expect(await reloaded.matchPassword(PASSWORD)).toBe(true);
    });

    it('hashes a changed password once and keeps it valid on later saves', async () => {
        const user = await createUser().save();

        user.setPassword(NEW_PASSWORD);
        await user.save();

        const reloaded = await User.findById(user._id);
        expect(reloaded.password).not.toBe(NEW_PASSWORD);
        expect(await reloaded.matchPassword(NEW_PASSWORD)).toBe(true);
        expect(await reloaded.matchPassword(PASSWORD)).toBe(false);

        const storedHash = reloaded.password;
        await reloaded.save();
        expect((await User.findById(user._id)).password).toBe(storedHash);
    });

    it('exposes one user view without the stored credential', async () => {
        const user = await createUser().save();

        expect(User.userView(user)).toEqual({
            id: user._id,
            displayName: 'Ana',
            email: 'ana@example.com',
            role: 'member'
        });
    });
});
