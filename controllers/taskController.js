const db = require('../models/db');
const { google } = require('googleapis');

const oAuth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
);
oAuth2Client.setCredentials({ refresh_token: process.env.GOOGLE_REFRESH_TOKEN });
const calendar = google.calendar({ version: 'v3', auth: oAuth2Client });

exports.getAllTasks = (req, res) => {
    db.query('SELECT * FROM tasks', (err, results) => {
        if (err) throw err;
        res.render('index', { tasks: results });
    });
};

exports.showForm = (req, res) => res.render('form', { task: {} });

exports.createTask = (req, res) => {
    const { title, description, due_date } = req.body;

    const event = {
        summary: title,
        description: description,
        start: { dateTime: new Date(due_date) },
        end: { dateTime: new Date(due_date) },
    };

    calendar.events.insert({
        calendarId: 'primary',
        resource: event,
    }, (err, eventRes) => {
        if (err) return console.error('Erro ao criar evento: ', err);
        const googleEventId = eventRes.data.id;

        db.query('INSERT INTO tasks (title, description, due_date, google_event_id) VALUES (?, ?, ?, ?)',
            [title, description, due_date, googleEventId],
            (err) => {
                if (err) throw err;
                res.redirect('/');
            }
        );
    });
};

exports.showEditForm = (req, res) => {
    const { id } = req.params;
    db.query('SELECT * FROM tasks WHERE id = ?', [id], (err, results) => {
        if (err) throw err;
        res.render('form', { task: results[0] });
    });
};

exports.updateTask = (req, res) => {
    const { id } = req.params;
    const { title, description, due_date } = req.body;

    db.query('UPDATE tasks SET title=?, description=?, due_date=? WHERE id=?',
        [title, description, due_date, id],
        (err) => {
            if (err) throw err;
            res.redirect('/');
        }
    );
};

exports.deleteTask = (req, res) => {
    const { id } = req.params;
    db.query('SELECT google_event_id FROM tasks WHERE id=?', [id], (err, results) => {
        if (err) throw err;
        const eventId = results[0].google_event_id;

        calendar.events.delete({
            calendarId: 'primary',
            eventId: eventId,
        }, (err) => {
            if (err) console.error('Erro ao deletar evento no Google Calendar: ', err);
            db.query('DELETE FROM tasks WHERE id=?', [id], (err) => {
                if (err) throw err;
                res.redirect('/');
            });
        });
    });
};
