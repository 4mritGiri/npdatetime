//! The native half of bindings/java: the static methods of npdatetime.Native.

use jni::JNIEnv;
use jni::objects::{JClass, JIntArray, JObject, JString, JValue};
use jni::sys::{jboolean, jint};
use npdatetime::NepaliDate;
use npdatetime::astronomical::fields::Value;

use crate::{
    Answer, add_days, bs, days_in_month, festivals, from_ad, iso_date, iso_time, panchang,
    set_calendar, text,
};

/// Run `work`. When it fails, Java sees a DateTimeException and the returned default is never used.
fn answer<'a, T: Default>(
    env: &mut JNIEnv<'a>,
    work: impl FnOnce(&mut JNIEnv<'a>) -> Answer<T>,
) -> T {
    let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| work(env)))
        .unwrap_or_else(|_| Err("Internal error in npdatetime".into()));
    result.unwrap_or_else(|reason| {
        // An exception of Java itself, such as OutOfMemoryError, is already on its way.
        if !env.exception_check().unwrap_or(true) {
            let _ = env.throw_new("java/time/DateTimeException", reason);
        }
        T::default()
    })
}

fn three<'a>(env: &mut JNIEnv<'a>, (y, m, d): (i32, u8, u8)) -> Answer<JIntArray<'a>> {
    let array = env.new_int_array(3).map_err(text)?;
    env.set_int_array_region(&array, 0, &[y, m.into(), d.into()])
        .map_err(text)?;
    Ok(array)
}

fn parts(date: NepaliDate) -> (i32, u8, u8) {
    (date.year, date.month, date.day)
}

/// Maps, lists, String, Long, Boolean and null, as a JSON library would give them.
fn object<'a>(env: &mut JNIEnv<'a>, value: &Value) -> jni::errors::Result<JObject<'a>> {
    match value {
        Value::None => Ok(JObject::null()),
        Value::Text(x) => Ok(env.new_string(x)?.into()),
        Value::Time(x) => Ok(env.new_string(iso_time(*x))?.into()),
        Value::Date(y, m, d) => Ok(env.new_string(iso_date(*y, *m, *d))?.into()),
        Value::Flag(x) => env
            .call_static_method(
                "java/lang/Boolean",
                "valueOf",
                "(Z)Ljava/lang/Boolean;",
                &[JValue::from(*x)],
            )?
            .l(),
        Value::Number(x) => env
            .call_static_method(
                "java/lang/Long",
                "valueOf",
                "(J)Ljava/lang/Long;",
                &[JValue::from(*x)],
            )?
            .l(),
        // Each entry in a frame of its own: Java promises room for only 16 references at a time.
        Value::Map(fields) => {
            let map = env.new_object("java/util/LinkedHashMap", "()V", &[])?;
            for (name, value) in fields {
                env.with_local_frame(8, |env| -> jni::errors::Result<()> {
                    let key = env.new_string(name)?;
                    let value = object(env, value)?;
                    env.call_method(
                        &map,
                        "put",
                        "(Ljava/lang/Object;Ljava/lang/Object;)Ljava/lang/Object;",
                        &[JValue::from(&key), JValue::from(&value)],
                    )?;
                    Ok(())
                })?;
            }
            Ok(map)
        }
        Value::List(items) => {
            let list = env.new_object("java/util/ArrayList", "()V", &[])?;
            for item in items {
                env.with_local_frame(8, |env| -> jni::errors::Result<()> {
                    let item = object(env, item)?;
                    env.call_method(
                        &list,
                        "add",
                        "(Ljava/lang/Object;)Z",
                        &[JValue::from(&item)],
                    )?;
                    Ok(())
                })?;
            }
            Ok(list)
        }
    }
}

#[unsafe(no_mangle)]
pub extern "system" fn Java_npdatetime_Native_toAd<'a>(
    mut env: JNIEnv<'a>,
    _: JClass<'a>,
    year: jint,
    month: jint,
    day: jint,
) -> JIntArray<'a> {
    answer(&mut env, |env| {
        let ad = bs(year, month, day)?.to_gregorian().map_err(text)?;
        three(env, ad)
    })
}

#[unsafe(no_mangle)]
pub extern "system" fn Java_npdatetime_Native_fromAd<'a>(
    mut env: JNIEnv<'a>,
    _: JClass<'a>,
    year: jint,
    month: jint,
    day: jint,
) -> JIntArray<'a> {
    answer(&mut env, |env| {
        let date = from_ad(year, month, day)?;
        three(env, parts(date))
    })
}

#[unsafe(no_mangle)]
pub extern "system" fn Java_npdatetime_Native_today<'a>(
    mut env: JNIEnv<'a>,
    _: JClass<'a>,
) -> JIntArray<'a> {
    answer(&mut env, |env| {
        let date = NepaliDate::today().map_err(text)?;
        three(env, parts(date))
    })
}

#[unsafe(no_mangle)]
pub extern "system" fn Java_npdatetime_Native_addDays<'a>(
    mut env: JNIEnv<'a>,
    _: JClass<'a>,
    year: jint,
    month: jint,
    day: jint,
    days: jint,
) -> JIntArray<'a> {
    answer(&mut env, |env| {
        let date = add_days(&bs(year, month, day)?, days)?;
        three(env, parts(date))
    })
}

#[unsafe(no_mangle)]
pub extern "system" fn Java_npdatetime_Native_daysInMonth<'a>(
    mut env: JNIEnv<'a>,
    _: JClass<'a>,
    year: jint,
    month: jint,
) -> jint {
    answer(&mut env, |_| days_in_month(year, month))
}

#[unsafe(no_mangle)]
pub extern "system" fn Java_npdatetime_Native_format<'a>(
    mut env: JNIEnv<'a>,
    _: JClass<'a>,
    year: jint,
    month: jint,
    day: jint,
    pattern: JString<'a>,
) -> JString<'a> {
    answer(&mut env, |env| {
        let pattern: String = env.get_string(&pattern).map_err(text)?.into();
        env.new_string(bs(year, month, day)?.format_date(&pattern))
            .map_err(text)
    })
}

#[unsafe(no_mangle)]
pub extern "system" fn Java_npdatetime_Native_fiscalYear<'a>(
    mut env: JNIEnv<'a>,
    _: JClass<'a>,
    year: jint,
    month: jint,
    day: jint,
) -> JString<'a> {
    answer(&mut env, |env| {
        env.new_string(bs(year, month, day)?.fiscal_year())
            .map_err(text)
    })
}

#[unsafe(no_mangle)]
pub extern "system" fn Java_npdatetime_Native_fiscalQuarter<'a>(
    mut env: JNIEnv<'a>,
    _: JClass<'a>,
    year: jint,
    month: jint,
    day: jint,
) -> jint {
    answer(&mut env, |_| {
        Ok(bs(year, month, day)?.fiscal_quarter().into())
    })
}

#[unsafe(no_mangle)]
pub extern "system" fn Java_npdatetime_Native_panchang<'a>(
    mut env: JNIEnv<'a>,
    _: JClass<'a>,
    year: jint,
    month: jint,
    day: jint,
) -> JObject<'a> {
    answer(&mut env, |env| {
        let day = panchang(&bs(year, month, day)?)?;
        object(env, &day).map_err(text)
    })
}

#[unsafe(no_mangle)]
pub extern "system" fn Java_npdatetime_Native_festivals<'a>(
    mut env: JNIEnv<'a>,
    _: JClass<'a>,
    year: jint,
    astronomical: jboolean,
) -> JObject<'a> {
    answer(&mut env, |env| {
        let found = festivals(year, astronomical != 0)?;
        object(env, &found).map_err(text)
    })
}

#[unsafe(no_mangle)]
pub extern "system" fn Java_npdatetime_Native_setCalendar<'a>(
    mut env: JNIEnv<'a>,
    _: JClass<'a>,
    json: JString<'a>,
) {
    answer(&mut env, |env| {
        let json: String = env.get_string(&json).map_err(text)?.into();
        set_calendar(&json)
    })
}

#[unsafe(no_mangle)]
pub extern "system" fn Java_npdatetime_Native_resetCalendar<'a>(_: JNIEnv<'a>, _: JClass<'a>) {
    npdatetime::reset_calendar();
}

#[unsafe(no_mangle)]
pub extern "system" fn Java_npdatetime_Native_confirmedYear<'a>(
    _: JNIEnv<'a>,
    _: JClass<'a>,
) -> jint {
    npdatetime::calendar().confirmed()
}
